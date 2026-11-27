"use server";

import { redirect } from "next/navigation";
import { cantPayReason, getOpenSessionIds, getPayInfo, recordCheckoutExpired, recordNewCheckout } from "@/lib/payments";
import { siteUrl, stripe, stripeEnabled } from "@/lib/stripe";

/** Send the payer to Stripe Checkout for their team fee. */
export async function startCheckout(token: string) {
  const info = await getPayInfo(token);
  if (!info) redirect("/");
  if (!stripeEnabled() || cantPayReason(info)) redirect(`/pay/${token}`);

  const amount = info.fee_cents!;
  const site = await siteUrl();

  // Close any checkout this team started earlier, so the fee can't be paid twice
  for (const { stripe_session_id } of await getOpenSessionIds(info.registration_id)) {
    try {
      await stripe().checkout.sessions.expire(stripe_session_id);
    } catch {
      // Already completed or expired on Stripe's side; the webhook records which
    }
    await recordCheckoutExpired(stripe_session_id);
  }

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    currency: "cad",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "cad",
          unit_amount: amount,
          product_data: {
            name: `${info.league_name} team fee`,
            description: `${info.team_name ?? "Team"} · ${info.season_name}`,
          },
        },
      },
    ],
    customer_email: info.contact_email,
    client_reference_id: String(info.registration_id),
    metadata: { registration_id: String(info.registration_id) },
    payment_intent_data: { metadata: { registration_id: String(info.registration_id) } },
    success_url: `${site}/pay/${token}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/pay/${token}?cancelled=1`,
  });

  await recordNewCheckout(info.registration_id, session.id, amount);
  redirect(session.url!);
}
