import "server-only";
import type Stripe from "stripe";
import { consentText } from "@/lib/consent";
import { sendOrderConfirmation } from "@/lib/email";
import { orderState } from "@/lib/order-state";
import { stripeClient } from "@/lib/stripe";
import { supabaseService } from "@/lib/supabase/admin";

/**
 * Brings our order and entitlement in line with what Stripe says NOW. Events are only a trigger,
 * so duplicates and out-of-order delivery converge to the same result.
 */
export async function syncCheckoutSession(sessionId: string, { asyncFailed = false } = {}) {
  const stripe = stripeClient();
  if (!stripe) throw new Error("Stripe is not configured");
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items", "payment_intent.latest_charge", "invoice"],
  });
  if (session.mode !== "payment" || session.status !== "complete") return;

  const db = supabaseService();
  // Trust only our own mapping: the line item's Stripe price -> our price row -> product.
  const stripePriceId = session.line_items?.data[0]?.price?.id;
  const { data: price } = await db.from("prices").select("id,product_id").eq("stripe_price_id", stripePriceId ?? "").maybeSingle();
  if (!price) return; // not a purchase made by this shop (e.g. a Payment Link in the same account)

  const { data: customer } = await db
    .from("customers")
    .select("id,email")
    .eq("id", session.client_reference_id ?? "00000000-0000-0000-0000-000000000000")
    .maybeSingle();
  if (!customer) throw new Error("Checkout session has no matching customer");

  const intent = session.payment_intent as Stripe.PaymentIntent | null;
  const charge = (intent?.latest_charge ?? null) as Stripe.Charge | null;
  const disputes = intent && charge?.disputed ? (await stripe.disputes.list({ payment_intent: intent.id })).data : [];
  const { status, grant } = orderState({
    sessionStatus: session.status,
    paymentStatus: session.payment_status,
    asyncFailed: asyncFailed || intent?.status === "requires_payment_method",
    amountCharged: charge?.amount ?? 0,
    amountRefunded: charge?.amount_refunded ?? 0,
    disputeStatuses: disputes.map((d) => d.status),
  });

  const invoice = session.invoice as Stripe.Invoice | null;
  const { data: newlyPaid, error } = await db.rpc("apply_checkout_state", {
    p_session: session.id,
    p_payment_intent: intent?.id ?? null,
    p_customer: customer.id,
    p_product: price.product_id,
    p_price: price.id,
    p_amount: session.amount_total ?? 0,
    p_tax: session.total_details?.amount_tax ?? 0,
    p_currency: (session.currency ?? "eur").toUpperCase(),
    p_status: status,
    p_grant: grant,
    p_receipt: invoice?.hosted_invoice_url ?? charge?.receipt_url ?? null,
  });
  if (error) throw new Error(`Could not record the order: ${error.message}`);

  const consent = consentText(session.metadata?.withdrawal_consent);
  const consentAt = new Date(session.created * 1000).toISOString();
  if (consent) {
    const saved = await db
      .from("orders")
      .update({ withdrawal_consent_at: consentAt, withdrawal_consent_text: consent })
      .eq("stripe_checkout_session_id", session.id)
      .is("withdrawal_consent_at", null);
    // Stripe keeps the consent on the session, so Re-sync can fill this in later.
    if (saved.error) console.error("Could not record the withdrawal consent", saved.error.code);
  }

  if (newlyPaid) {
    const { data: product } = await db.from("products").select("title").eq("id", price.product_id).single();
    // The purchase is already recorded; a mail problem must not make Stripe retry.
    const agreed = consent ? { text: consent, at: consentAt } : null;
    await sendOrderConfirmation(customer.email, product?.title ?? "your product", agreed).catch(() => console.error("Order email failed"));
  }
}

/** Refund and dispute events name a PaymentIntent; find the Checkout Session behind it. */
export async function syncPaymentIntent(paymentIntentId: string) {
  const stripe = stripeClient();
  if (!stripe) throw new Error("Stripe is not configured");
  const { data } = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 });
  if (data[0]) await syncCheckoutSession(data[0].id);
}
