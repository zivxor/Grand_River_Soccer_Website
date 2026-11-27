import type Stripe from "stripe";
import type { RowDataPacket } from "mysql2";
import { execute, query, transaction } from "./db";
import { emailEnabled, payLinkEmail, sendEmail } from "./email";
import { siteUrl, stripeEnabled } from "./stripe";

// Team fees, paid online through Stripe Checkout.
// A registration counts as paid when it has a payment with status 'paid'.
// (registrations.status also moves pending → paid, but admins change that
// status by hand, e.g. to 'confirmed', so it isn't the record of payment.)

export type PayInfo = {
  registration_id: number;
  pay_token: string | null;
  type: "team" | "individual";
  team_name: string | null;
  contact_name: string;
  contact_email: string;
  status: "pending" | "paid" | "confirmed" | "waitlist" | "cancelled";
  league_name: string;
  season_name: string;
  fee_cents: number | null;
  paid_cents: number | null; // set if already paid
  paid_at: Date | null;
};

const PAY_INFO_SELECT = `
    SELECT r.id AS registration_id, r.pay_token, r.type, r.team_name, r.contact_name, r.contact_email, r.status,
            l.name AS league_name, s.name AS season_name, ls.fee_cents,
            p.amount_cents AS paid_cents, p.paid_at
     FROM registrations r
     JOIN league_seasons ls ON ls.id = r.league_season_id
     JOIN leagues l ON l.id = ls.league_id
     JOIN seasons s ON s.id = ls.season_id
     LEFT JOIN payments p ON p.registration_id = r.id AND p.status = 'paid'`;

export async function getPayInfo(token: string) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return null;
  const rows = await query<PayInfo>(`${PAY_INFO_SELECT} WHERE r.pay_token = ? LIMIT 1`, [token]);
  return rows[0] ?? null;
}

export type PayLinkEmailResult = "sent" | "failed" | "email-off" | "stripe-off" | "not-needed";

/**
 * Email a team its pay link. Skipped for registrations that can't pay right now
 * (individual, already paid, cancelled, waitlisted) and when Stripe or email
 * isn't set up. Records when it was sent.
 */
export async function emailPayLink(registrationId: number): Promise<PayLinkEmailResult> {
  const [info] = await query<PayInfo>(`${PAY_INFO_SELECT} WHERE r.id = ? LIMIT 1`, [registrationId]);
  if (!info?.pay_token) return "not-needed";
  const reason = cantPayReason(info);
  if (reason && reason !== "no-fee") return "not-needed";
  if (!stripeEnabled()) return "stripe-off";
  if (!emailEnabled()) return "email-off";

  const sent = await sendEmail(
    payLinkEmail({
      to: info.contact_email,
      contactName: info.contact_name,
      teamName: info.team_name ?? "your team",
      leagueName: info.league_name,
      seasonName: info.season_name,
      feeCents: info.fee_cents,
      link: `${await siteUrl()}/pay/${info.pay_token}`,
    }),
  );
  if (!sent) return "failed";
  await execute("UPDATE registrations SET pay_link_sent_at = NOW() WHERE id = ?", [registrationId]);
  return "sent";
}

/** Why this registration can't be paid right now, or null if it can. */
export function cantPayReason(info: PayInfo) {
  if (info.type !== "team") return "individual";
  if (info.paid_cents != null) return "paid";
  if (info.status === "cancelled") return "cancelled";
  if (info.status === "waitlist") return "waitlist";
  if (!info.fee_cents) return "no-fee";
  return null;
}

/** Open checkouts for a registration, so a new one can close them (no paying twice). */
export function getOpenSessionIds(registrationId: number) {
  return query<{ stripe_session_id: string }>(
    "SELECT stripe_session_id FROM payments WHERE registration_id = ? AND status = 'open'",
    [registrationId],
  );
}

export async function recordNewCheckout(registrationId: number, sessionId: string, amountCents: number) {
  await execute(
    "INSERT INTO payments (registration_id, stripe_session_id, amount_cents, currency) VALUES (?, ?, ?, 'cad')",
    [registrationId, sessionId, amountCents],
  );
}

/**
 * Record a finished Checkout Session. Called by the webhook and when the payer
 * comes back to the site, so it must be safe to run twice. Only marks the payment
 * paid if Stripe says it's paid and the amount and currency match what we asked for.
 */
export async function recordCheckoutResult(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid") return false;
  const paymentIntent =
    typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);

  return transaction(async (conn) => {
    const [rows] = await conn.query<RowDataPacket[]>(
      "SELECT id, registration_id, amount_cents, currency, status FROM payments WHERE stripe_session_id = ? FOR UPDATE",
      [session.id],
    );
    const payment = rows[0];
    if (!payment) return false;
    if (payment.status === "paid") return true;
    if (session.amount_total !== payment.amount_cents || session.currency !== payment.currency) {
      console.error(`Stripe session ${session.id}: amount/currency doesn't match payment ${payment.id}`);
      return false;
    }

    await conn.query(
      "UPDATE payments SET status = 'paid', paid_at = NOW(), stripe_payment_intent_id = ? WHERE id = ?",
      [paymentIntent, payment.id],
    );
    await conn.query("UPDATE registrations SET status = 'paid' WHERE id = ? AND status = 'pending'", [
      payment.registration_id,
    ]);
    return true;
  });
}

/** Staff took the fee outside Stripe (e-Transfer, cash, cheque). */
export async function recordOfflinePayment(registrationId: number, amountCents: number, note: string | null, adminId: number) {
  await transaction(async (conn) => {
    await conn.query(
      `INSERT INTO payments (registration_id, method, amount_cents, status, paid_at, recorded_by, note)
       VALUES (?, 'offline', ?, 'paid', NOW(), ?, ?)`,
      [registrationId, amountCents, adminId, note],
    );
    await conn.query("UPDATE registrations SET status = 'paid' WHERE id = ? AND status = 'pending'", [registrationId]);
  });
}

/** Undo a mistaken offline payment. Stripe payments are refunded in Stripe instead. */
export async function voidOfflinePayment(paymentId: number) {
  await execute("UPDATE payments SET status = 'refunded' WHERE id = ? AND method = 'offline'", [paymentId]);
}

export async function recordCheckoutExpired(sessionId: string) {
  await execute("UPDATE payments SET status = 'expired' WHERE stripe_session_id = ? AND status = 'open'", [sessionId]);
}

/** Stripe sends charge.refunded for full and partial refunds; only a full one counts. */
export async function recordRefund(charge: Stripe.Charge) {
  if (!charge.refunded) return;
  const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!pi) return;
  await execute("UPDATE payments SET status = 'refunded' WHERE stripe_payment_intent_id = ? AND status = 'paid'", [pi]);
}

export type PaymentRow = {
  id: number;
  method: "stripe" | "offline";
  note: string | null;
  recorded_by_name: string | null;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  amount_cents: number;
  status: "open" | "paid" | "expired" | "refunded";
  created_at: Date;
  paid_at: Date | null;
};

export function getPaymentsForRegistration(registrationId: number) {
  return query<PaymentRow>(
    `SELECT p.id, p.method, p.note, a.name AS recorded_by_name, p.stripe_session_id,
            p.stripe_payment_intent_id, p.amount_cents, p.status, p.created_at, p.paid_at
     FROM payments p LEFT JOIN admins a ON a.id = p.recorded_by
     WHERE p.registration_id = ? ORDER BY p.created_at DESC`,
    [registrationId],
  );
}
