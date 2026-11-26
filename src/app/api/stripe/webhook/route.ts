import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { syncCheckoutSession, syncPaymentIntent } from "@/lib/fulfilment";
import { stripeClient } from "@/lib/stripe";
import { supabaseService } from "@/lib/supabase/admin";

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : v?.id);

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      return syncCheckoutSession(event.data.object.id);
    case "checkout.session.async_payment_failed":
      return syncCheckoutSession(event.data.object.id, { asyncFailed: true });
    case "charge.refunded":
    case "charge.dispute.created":
    case "charge.dispute.closed": {
      const intent = idOf(event.data.object.payment_intent);
      return intent ? syncPaymentIntent(intent) : undefined;
    }
  }
}

export async function POST(request: NextRequest) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new NextResponse("Payments are not configured", { status: 503 });

  let event: Stripe.Event;
  try {
    // The signature is computed over the raw body: do not parse it first.
    event = stripe.webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new NextResponse("Invalid signature", { status: 400 });
  }

  const db = supabaseService();
  const seen = await db.from("stripe_webhook_events").select("processed,attempts").eq("id", event.id).maybeSingle();
  if (seen.error) return new NextResponse("Unavailable", { status: 500 });
  if (seen.data?.processed) return NextResponse.json({ received: true, duplicate: true });

  const attempts = (seen.data?.attempts ?? 0) + 1;
  const logged = await db.from("stripe_webhook_events").upsert({ id: event.id, type: event.type, attempts });
  if (logged.error) return new NextResponse("Unavailable", { status: 500 });

  try {
    await handle(event); // idempotent, so a concurrent duplicate delivery is harmless
  } catch (err) {
    const message = err instanceof Error ? err.message.slice(0, 500) : "unknown error";
    await db.from("stripe_webhook_events").update({ last_error: message }).eq("id", event.id);
    console.error("Webhook processing failed", event.id, event.type);
    return new NextResponse("Processing failed", { status: 500 }); // Stripe retries
  }
  await db.from("stripe_webhook_events").update({ processed: true, processed_at: new Date().toISOString(), last_error: null }).eq("id", event.id);
  return NextResponse.json({ received: true });
}
