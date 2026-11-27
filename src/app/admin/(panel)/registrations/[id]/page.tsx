import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import { STATUS_STYLE } from "@/components/admin/registrationStatus";
import { requireAdmin } from "@/lib/auth";
import { getRegistration, getTeamsForLeagueSeason } from "@/lib/admin-queries";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { fmtDate, fmtFee, fmtTime } from "@/lib/format";
import { getPaymentsForRegistration } from "@/lib/payments";
import { siteUrl, stripeDashboardUrl, stripeEnabled } from "@/lib/stripe";
import {
  addOfflinePayment,
  addRegistrationToTeam,
  createTeamFromRegistration,
  sendPayLink,
  setRegistrationStatus,
  voidPayment,
} from "../actions";
import { emailEnabled } from "@/lib/email";

export const metadata = { title: "Registration" };

const ERRORS: Record<string, string> = {
  status: "Choose a status.",
  name: "Enter a team name.",
  taken: "There's already a team with that name in this league. Pick another name.",
  team: "Choose a team from this league.",
  gone: "This registration has already been placed on a team.",
  amount: "Enter the amount paid, like 850 or 850.00.",
};
const DONE: Record<string, string> = {
  status: "Status saved.",
  placed: "Done. They're on the team and the registration is confirmed.",
  payment: "Payment recorded.",
  "off-waitlist": "Status saved. The team's pay link is being emailed to them.",
  voided: "Payment voided.",
};

const EMAIL_RESULT: Record<string, { kind: "success" | "error"; text: string }> = {
  sent: { kind: "success", text: "Pay link emailed." },
  failed: { kind: "error", text: "The email couldn't be sent. Check the SMTP settings and the server log." },
  "email-off": { kind: "error", text: "Email isn't set up yet (SMTP settings in .env.local)." },
  "stripe-off": { kind: "error", text: "Stripe isn't set up yet, so there's nothing to pay online." },
  "not-needed": { kind: "error", text: "This registration can't pay right now (paid, cancelled or waitlisted)." },
};

const PAYMENT_STYLE: Record<string, string> = {
  paid: "text-green-700",
  open: "text-amber-700",
  expired: "text-gray-500",
  refunded: "text-red-700",
};

export default async function RegistrationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string; error?: string; email?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { done, error, email }] = await Promise.all([params, searchParams]);
  const emailResult = email ? EMAIL_RESULT[email] : undefined;
  const reg = await getRegistration(Number(id));
  if (!reg) notFound();
  const [teams, payments] = await Promise.all([
    reg.type === "individual" && !reg.placed_team_id ? getTeamsForLeagueSeason(reg.league_season_id) : [],
    reg.type === "team" ? getPaymentsForRegistration(reg.id) : [],
  ]);
  const payLink = reg.pay_token ? `${await siteUrl()}/pay/${reg.pay_token}` : null;

  return (
    <>
      <Link href="/admin/registrations" className="text-sm text-brand hover:underline">← All registrations</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl uppercase text-brand-dark">
          {reg.type === "team" ? reg.team_name : reg.contact_name}
        </h1>
        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[reg.status]}`}>{reg.status}</span>
      </div>

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{ERRORS[error] ?? "Something went wrong."}</Notice>}
      {emailResult && <Notice kind={emailResult.kind}>{emailResult.text}</Notice>}

      <div className="card mb-6">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[max-content_1fr]">
          <dt className="font-medium text-gray-500">League</dt>
          <dd>{reg.division_name}: {reg.league_name} ({reg.season_name})</dd>
          <dt className="font-medium text-gray-500">Type</dt>
          <dd>{reg.type === "team" ? "Team" : "Individual (needs a team)"}</dd>
          <dt className="font-medium text-gray-500">Contact</dt>
          <dd>
            {reg.contact_name} · <a href={`mailto:${reg.contact_email}`} className="text-brand hover:underline">{reg.contact_email}</a>
            {reg.contact_phone && ` · ${reg.contact_phone}`}
          </dd>
          <dt className="font-medium text-gray-500">Received</dt>
          <dd>{fmtDate(reg.created_at)} {fmtTime(reg.created_at)}</dd>
          <dt className="font-medium text-gray-500">Waiver</dt>
          <dd>{reg.waiver_accepted_at ? `Accepted ${fmtDate(reg.waiver_accepted_at)}` : "Not accepted"}</dd>
          {reg.notes && (
            <>
              <dt className="font-medium text-gray-500">Notes</dt>
              <dd className="whitespace-pre-line">{reg.notes}</dd>
            </>
          )}
        </dl>
      </div>

      {reg.type === "team" && (
        <div className="card mb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Team fee</h2>
            {reg.paid_cents != null ? (
              <span className="font-semibold text-green-700">Paid {fmtFee(reg.paid_cents)}</span>
            ) : (
              <span className="font-semibold text-amber-700">
                Unpaid{reg.fee_cents ? `: ${fmtFee(reg.fee_cents)} due` : " (no fee set for this league)"}
              </span>
            )}
          </div>

          {payLink && reg.paid_cents == null && (
            <div>
              <label className="label" htmlFor="paylink">Pay link: send this to the team</label>
              <input id="paylink" className="input bg-gray-50 text-sm" readOnly value={payLink} />
              {!stripeEnabled() && (
                <p className="mt-1 text-sm text-amber-700">Stripe isn&apos;t set up yet, so this page can&apos;t take payments.</p>
              )}
              <form action={sendPayLink.bind(null, reg.id)} className="mt-3 flex flex-wrap items-center gap-3">
                <button type="submit" className="btn" disabled={!emailEnabled() || !stripeEnabled()}>
                  {reg.pay_link_sent_at ? "Email pay link again" : "Email pay link"}
                </button>
                <span className="text-sm text-gray-500">
                  {reg.pay_link_sent_at
                    ? `Last emailed to ${reg.contact_email} on ${fmtDate(reg.pay_link_sent_at)} ${fmtTime(reg.pay_link_sent_at)}.`
                    : `Not emailed yet.${emailEnabled() ? "" : " Email isn't set up (SMTP settings)."}`}
                </span>
              </form>
            </div>
          )}

          {payments.length > 0 && (
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-gray-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-4 text-gray-600">{fmtDate(p.paid_at ?? p.created_at)}</td>
                    <td className="py-2 pr-4">{fmtFee(p.amount_cents)}</td>
                    <td className={`py-2 pr-4 font-medium ${PAYMENT_STYLE[p.status]}`}>
                      {p.method === "offline" && p.status === "refunded" ? "voided" : p.status}
                    </td>
                    <td className="py-2 pr-4 text-gray-600">
                      {p.method === "stripe"
                        ? "Stripe"
                        : `Offline${p.note ? `: ${p.note}` : ""}${p.recorded_by_name ? ` (by ${p.recorded_by_name})` : ""}`}
                    </td>
                    <td className="py-2 text-right">
                      {p.method === "stripe" && p.stripe_payment_intent_id ? (
                        <a href={stripeDashboardUrl(p.stripe_payment_intent_id)} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                          View in Stripe
                        </a>
                      ) : p.method === "offline" && p.status === "paid" ? (
                        <form action={voidPayment.bind(null, reg.id, p.id)}>
                          <ConfirmButton message="Void this offline payment? Use this if it was entered by mistake.">Void</ConfirmButton>
                        </form>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reg.paid_cents == null && (
            <form action={addOfflinePayment.bind(null, reg.id)} className="flex flex-wrap items-end gap-3 border-t border-gray-100 pt-4">
              <div>
                <label className="label" htmlFor="amount">Paid another way? Amount ($)</label>
                <input className="input w-32" id="amount" name="amount" inputMode="decimal" required
                  defaultValue={reg.fee_cents ? (reg.fee_cents / 100).toFixed(2) : ""} />
              </div>
              <div className="min-w-56 flex-1">
                <label className="label" htmlFor="note">Note</label>
                <input className="input" id="note" name="note" maxLength={255} placeholder="e-Transfer, cash, cheque #…" />
              </div>
              <button className="btn" type="submit">Record payment</button>
            </form>
          )}
          <p className="text-sm text-gray-500">Refund Stripe payments from the Stripe dashboard; they&apos;re marked refunded here automatically.</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form action={setRegistrationStatus.bind(null, reg.id)} className="card space-y-4">
          <h2 className="font-semibold">Status</h2>
          <select className="input" name="status" defaultValue={reg.status}>
            <option value="pending">Pending: just received</option>
            <option value="paid">Paid</option>
            <option value="confirmed">Confirmed: on a team</option>
            <option value="waitlist">Waitlist</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button className="btn" type="submit">Save status</button>
        </form>

        <div className="card space-y-4">
          <h2 className="font-semibold">Team</h2>
          {reg.placed_team_id ? (
            <p>
              On{" "}
              <Link href={`/admin/teams/${reg.placed_team_id}`} className="font-medium text-brand hover:underline">
                {reg.placed_team_name}
              </Link>
              .
            </p>
          ) : reg.type === "team" ? (
            <form action={createTeamFromRegistration.bind(null, reg.id)} className="space-y-4">
              <p className="text-gray-600">Creates the team in {reg.league_name} with {reg.contact_name} as captain.</p>
              <div>
                <label className="label" htmlFor="team_name">Team name</label>
                <input className="input" id="team_name" name="team_name" required maxLength={100} defaultValue={reg.team_name ?? ""} />
              </div>
              <button className="btn" type="submit">Create team</button>
            </form>
          ) : teams.length === 0 ? (
            <p className="text-gray-600">
              {reg.league_name} has no teams yet.{" "}
              <Link href={`/admin/teams?league=${reg.league_season_id}`} className="text-brand hover:underline">Add one</Link>.
            </p>
          ) : (
            <form action={addRegistrationToTeam.bind(null, reg.id)} className="space-y-4">
              <p className="text-gray-600">Adds {reg.contact_name} to a team&apos;s roster as a player.</p>
              <select className="input" name="team_id" required defaultValue="">
                <option value="" disabled>Choose a team…</option>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.players} players)</option>)}
              </select>
              <button className="btn" type="submit">Add to team</button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
