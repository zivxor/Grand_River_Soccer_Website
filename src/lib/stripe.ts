import Stripe from "stripe";
import { headers } from "next/headers";

let client: Stripe | null = null;

/** Online payment only turns on once the Stripe keys are in .env.local. */
export function stripeEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function stripe() {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    client = new Stripe(key);
  }
  return client;
}

/** Link to a payment in the Stripe dashboard (test or live, matching the key). */
export function stripeDashboardUrl(paymentIntentId: string) {
  const test = process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_");
  return `https://dashboard.stripe.com/${test ? "test/" : ""}payments/${paymentIntentId}`;
}

/** The site's public address, for the URLs Stripe sends people back to. */
export async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
