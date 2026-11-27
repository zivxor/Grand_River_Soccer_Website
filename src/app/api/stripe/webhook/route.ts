import type Stripe from "stripe";
import { recordCheckoutExpired, recordCheckoutResult, recordRefund } from "@/lib/payments";
import { stripe } from "@/lib/stripe";

// Stripe calls this when a payment finishes, expires or is refunded.
// Set it up in the Stripe dashboard (Developers → Webhooks) for these events:
//   checkout.session.completed, checkout.session.async_payment_succeeded,
//   checkout.session.expired, charge.refunded
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    // Must be the raw body: the signature is checked against the exact bytes
    event = stripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await recordCheckoutResult(event.data.object);
      break;
    case "checkout.session.expired":
      await recordCheckoutExpired(event.data.object.id);
      break;
    case "charge.refunded":
      await recordRefund(event.data.object);
      break;
  }
  // Anything thrown above returns a 500, and Stripe retries later
  return Response.json({ received: true });
}
