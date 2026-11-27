import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import { fmtDate, fmtFee } from "@/lib/format";
import { cantPayReason, getPayInfo, recordCheckoutResult } from "@/lib/payments";
import { emailEnabled } from "@/lib/email";
import { siteUrl, stripe, stripeEnabled } from "@/lib/stripe";
import { startCheckout } from "./actions";

export const metadata = { title: "Pay team fee", robots: { index: false } };

const CANT_PAY: Record<string, string> = {
  individual: "Individual registrations don't pay online. We'll be in touch once you're on a team.",
  cancelled: "This registration was cancelled. Contact us if that's a mistake.",
  waitlist: "Your team is on the waitlist. We'll email you if a spot opens up, and you can pay here then.",
  "no-fee": "The fee for this league hasn't been set yet. Check back soon, or contact us.",
};

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string; cancelled?: string; session_id?: string }>;
}) {
  const [{ token }, { new: isNew, cancelled, session_id }] = await Promise.all([params, searchParams]);

  // Back from Stripe: record the result now instead of waiting for the webhook
  if (session_id && stripeEnabled()) {
    try {
      await recordCheckoutResult(await stripe().checkout.sessions.retrieve(session_id));
    } catch {
      // Bad or unknown session id. The webhook still records real payments.
    }
  }

  const info = await getPayInfo(token);
  if (!info) notFound();
  const reason = cantPayReason(info);
  const link = `${await siteUrl()}/pay/${token}`;

  return (
    <>
      <PageHeader title="Team fee" subtitle={`${info.team_name ?? info.contact_name} · ${info.league_name} · ${info.season_name}`} />
      <div className="mx-auto max-w-2xl px-4 py-10">
        {isNew && (
          <Notice kind="success">
            You&apos;re registered! You can pay the team fee now or later. To pay later, come back to this
            page{emailEnabled() && stripeEnabled() ? `: we've emailed the link to ${info.contact_email}` : ": bookmark it or save the link below"}.
          </Notice>
        )}
        {cancelled && !info.paid_cents && <Notice kind="error">Payment cancelled. Nothing was charged.</Notice>}
        {session_id && !info.paid_cents && (
          <Notice kind="success">Thanks! Your payment is processing. This page will show it as paid shortly.</Notice>
        )}

        <div className="card space-y-5">
          {reason === "paid" ? (
            <div className="text-center">
              <div className="font-display text-4xl text-brand-dark">Paid</div>
              <p className="mt-2 text-gray-600">
                {fmtFee(info.paid_cents)} received{info.paid_at ? ` on ${fmtDate(info.paid_at)}` : ""}. Thanks!
              </p>
            </div>
          ) : reason ? (
            <p className="text-gray-700">{CANT_PAY[reason]}</p>
          ) : !stripeEnabled() ? (
            <p className="text-gray-700">
              Online payment isn&apos;t available right now. The team fee is <strong>{fmtFee(info.fee_cents)}</strong>.
              We&apos;ll email you payment details.
            </p>
          ) : (
            <form action={startCheckout.bind(null, token)} className="space-y-4 text-center">
              <div>
                <div className="text-sm uppercase tracking-wide text-gray-500">Team fee</div>
                <div className="font-display text-5xl text-brand-dark">{fmtFee(info.fee_cents)}</div>
                <div className="text-sm text-gray-500">CAD, for the whole team</div>
              </div>
              <button className="btn-accent w-full text-lg" type="submit">Pay now</button>
              <p className="text-sm text-gray-500">Secure card payment through Stripe. We never see your card number.</p>
            </form>
          )}

          {reason !== "paid" && (
            <div className="border-t border-gray-100 pt-4">
              <label className="label" htmlFor="paylink">Your pay link</label>
              <input id="paylink" className="input bg-gray-50 text-sm" readOnly value={link} />
              <p className="mt-1 text-sm text-gray-500">Anyone with this link can pay your team&apos;s fee, so only share it with your team.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
