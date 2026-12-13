"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isEntitlementValid, type EntitlementLike } from "@/lib/access";
import { ensureCustomer, getVerifiedUser } from "@/lib/auth";
import { CONSENT_VERSION, consentText } from "@/lib/consent";
import { stripeClient } from "@/lib/stripe";
import { supabaseService } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site-url";

const HOURLY_LIMIT = 10;

/** Inputs are a product id and the consent box. Amount, currency and Stripe price come from our database. */
export async function startCheckout(productId: string, formData: FormData) {
  if (!z.string().uuid().safeParse(productId).success) redirect("/products");
  const db = supabaseService();
  const { data: product } = await db
    .from("products")
    .select("id,slug,status,product_type")
    .eq("id", productId)
    .maybeSingle();
  if (!product || product.status !== "published" || product.product_type !== "excel_download") redirect("/products");
  const back = `/products/${product.slug}`;

  const user = await getVerifiedUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  // The browser requires the box too; never trust that alone.
  if (formData.get("consent") !== "on") redirect(back);
  const stripe = stripeClient();
  if (!stripe) redirect("/checkout/problem");

  const customerId = await ensureCustomer(user.id, user.email);
  const [price, file, owned, customer] = await Promise.all([
    db.from("prices").select("id,stripe_price_id").eq("product_id", product.id).eq("is_active", true).is("billing_interval", null).maybeSingle(),
    db.from("product_files").select("id").eq("product_id", product.id).eq("is_active", true).eq("withdrawn", false).limit(1),
    db.from("entitlements").select("status,revoked_at,valid_from,valid_until").eq("customer_id", customerId).eq("product_id", product.id),
    db.from("customers").select("stripe_customer_id").eq("id", customerId).single(),
  ]);
  // Never sell something we cannot deliver.
  if (!price.data?.stripe_price_id || !file.data?.length || owned.error || customer.error) redirect("/checkout/problem");
  if (owned.data.some((e) => isEntitlementValid(e as EntitlementLike))) redirect("/account/downloads");

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = await db.from("checkout_attempts").select("*", { count: "exact", head: true }).eq("customer_id", customerId).gte("created_at", since);
  if (recent.error) redirect("/checkout/problem");
  if ((recent.count ?? 0) >= HOURLY_LIMIT) redirect("/checkout/problem?reason=limit");
  await db.from("checkout_attempts").insert({ customer_id: customerId });

  const site = siteUrl();
  const tax = process.env.STRIPE_TAX_ENABLED === "true";
  let url: string | null = null;
  try {
    let stripeCustomer = customer.data.stripe_customer_id as string | null;
    if (!stripeCustomer) {
      stripeCustomer = (
        await stripe.customers.create({ email: user.email, metadata: { customer_id: customerId } }, { idempotencyKey: `customer-${customerId}` })
      ).id;
      await db.from("customers").update({ stripe_customer_id: stripeCustomer }).eq("id", customerId);
    }
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer: stripeCustomer,
        client_reference_id: customerId,
        line_items: [{ price: price.data.stripe_price_id, quantity: 1 }],
        invoice_creation: { enabled: true },
        // The session's creation time is the time of consent.
        metadata: { withdrawal_consent: CONSENT_VERSION },
        custom_text: { submit: { message: `You agreed: ${consentText(CONSENT_VERSION)}` } },
        success_url: `${site}/checkout/success`,
        cancel_url: `${site}${back}`,
        ...(tax && {
          automatic_tax: { enabled: true },
          billing_address_collection: "required" as const,
          customer_update: { address: "auto" as const, name: "auto" as const },
          tax_id_collection: { enabled: true },
        }),
        ...(process.env.STRIPE_PROMO_CODES === "true" && { allow_promotion_codes: true }),
        // Needs a terms-of-service URL set in the Stripe Dashboard.
        ...(process.env.STRIPE_REQUIRE_TOS === "true" && { consent_collection: { terms_of_service: "required" as const } }),
      },
      // A double click within the same minute reuses one session.
      { idempotencyKey: `checkout-${customerId}-${price.data.id}-${Math.floor(Date.now() / 60_000)}` },
    );
    url = session.url;
  } catch (err) {
    console.error("Checkout creation failed", err instanceof Error ? err.name : "");
  }
  redirect(url ?? "/checkout/problem");
}
