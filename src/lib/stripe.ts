import "server-only";
import Stripe from "stripe";
import { legalReady } from "@/data/site";
import { stripeKeyAllowed } from "@/lib/order-state";

/**
 * Server-only Stripe client, or null when payments are not configured. A live key works only
 * with STRIPE_ALLOW_LIVE=true AND finished legal pages.
 */
export function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  const allowLive = process.env.STRIPE_ALLOW_LIVE === "true" && legalReady;
  return stripeKeyAllowed(key, allowLive) ? new Stripe(key!) : null;
}

export const paymentsEnabled = () => stripeClient() !== null;
