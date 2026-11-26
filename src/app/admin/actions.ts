"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, requireAdmin } from "@/lib/admin";
import { stripeClient } from "@/lib/stripe";
import { supabaseService } from "@/lib/supabase/admin";

const slug = z.string().min(2).max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "lowercase letters, numbers and hyphens");

const productSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slug,
  short_description: z.string().trim().max(300),
  description: z.string().trim().max(10000),
  category_id: z.string().min(1),
  product_type: z.enum(["excel_download", "subscription"]),
  status: z.enum(["draft", "published", "coming_soon", "archived"]),
  file_format: z.string().trim().max(80),
  supported_excel: z.string().trim().max(200),
  license_terms: z.string().trim().max(5000),
  tax_note: z.string().trim().max(1000),
  demo_video_url: z.string().trim().url().startsWith("https://").or(z.literal("")),
  seo_title: z.string().trim().max(120),
  seo_description: z.string().trim().max(300),
  sort_order: z.coerce.number().int().min(0).max(9999),
  featured: z.boolean(),
});

function revalidateCatalog(slugValue?: string) {
  revalidatePath("/");
  revalidatePath("/products");
  if (slugValue) revalidatePath(`/products/${slugValue}`);
}

export async function createProduct(formData: FormData) {
  const { email } = await requireAdmin();
  const parsed = z
    .object({ title: z.string().trim().min(1).max(120), slug })
    .safeParse({ title: formData.get("title"), slug: formData.get("slug") });
  if (!parsed.success) redirect("/admin?error=invalid");
  const { data, error } = await supabaseService()
    .from("products")
    .insert({ ...parsed.data, category_id: "finance-planning", status: "draft" })
    .select("id")
    .single();
  if (error || !data) redirect("/admin?error=create");
  await audit(email, "product.create", data.id, { slug: parsed.data.slug });
  redirect(`/admin/${data.id}`);
}

export async function updateProduct(id: string, formData: FormData) {
  const { email } = await requireAdmin();
  const lines = (k: string) => String(formData.get(k) ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const parsed = productSchema.safeParse({
    ...Object.fromEntries(formData),
    featured: formData.get("featured") === "on",
  });
  if (!parsed.success) redirect(`/admin/${id}?error=invalid`);

  // FAQs: one "Question | Answer" per line.
  const faqs = lines("faqs")
    .map((l) => l.split("|").map((s) => s.trim()))
    .filter((p) => p[0] && p[1])
    .map(([q, a]) => ({ q, a }));
  const { demo_video_url, seo_title, seo_description, ...rest } = parsed.data;

  const db = supabaseService();
  const { error } = await db
    .from("products")
    .update({
      ...rest,
      features: lines("features"),
      faqs,
      demo_video_url: demo_video_url || null,
      seo_title: seo_title || null,
      seo_description: seo_description || null,
    })
    .eq("id", id);
  if (error) redirect(`/admin/${id}?error=save`);
  await audit(email, "product.update", id, { fields: Object.keys(parsed.data), status: parsed.data.status });
  revalidateCatalog(parsed.data.slug);
  redirect(`/admin/${id}?saved=1`);
}

/**
 * Displayed one-time price. Stripe Prices are immutable, so changing the amount deactivates the
 * old row and inserts a new one (history preserved). Linking the Stripe Price ID is Phase 3.
 */
export async function setPrice(id: string, formData: FormData) {
  const { email } = await requireAdmin();
  const eur = z.coerce.number().min(0).max(100000).safeParse(formData.get("amount"));
  if (!eur.success) redirect(`/admin/${id}?error=invalid`);
  const cents = Math.round(eur.data * 100);
  const tax = z.enum(["inclusive", "exclusive", "unspecified"]).catch("unspecified").parse(formData.get("tax_behavior"));
  const db = supabaseService();

  // Create the Stripe Price first, so a Stripe failure leaves the current price untouched.
  let stripePriceId: string | null = null;
  const stripe = stripeClient();
  if (stripe && cents > 0) {
    try {
      const { data: product } = await db.from("products").select("title").eq("id", id).single();
      const price = await stripe.prices.create({
        currency: "eur",
        unit_amount: cents,
        tax_behavior: tax,
        product_data: { name: product?.title ?? "Bokako product", metadata: { product_id: id } },
      });
      stripePriceId = price.id;
    } catch {
      redirect(`/admin/${id}?error=stripe`);
    }
  }

  const old = await db
    .from("prices")
    .update({ is_active: false })
    .eq("product_id", id)
    .eq("is_active", true)
    .is("billing_interval", null)
    .select("stripe_price_id");
  const { error } = await db
    .from("prices")
    .insert({ product_id: id, amount_cents: cents, currency: "EUR", tax_behavior: tax, billing_interval: null, stripe_price_id: stripePriceId });
  if (error) redirect(`/admin/${id}?error=save`);
  // Retire replaced prices in Stripe too (history is kept on both sides). Each price has its own
  // Stripe product, and Stripe refuses to archive a product's default price, so archive the product.
  for (const p of old.data ?? []) {
    if (!stripe || !p.stripe_price_id) continue;
    try {
      const retired = await stripe.prices.retrieve(p.stripe_price_id);
      await stripe.products.update(retired.product as string, { active: false });
    } catch {
      console.error("Could not archive a replaced Stripe price", p.stripe_price_id);
    }
  }
  await audit(email, "price.set", id, { amount_cents: cents, tax_behavior: tax });
  revalidateCatalog();
  redirect(`/admin/${id}?saved=1`);
}

/** Removes the stored object too, otherwise its public link keeps working. */
async function removeMedia(urls: string[]) {
  const keys = urls.map((u) => u.split("/object/public/product-media/")[1]).filter(Boolean);
  if (keys.length) await supabaseService().storage.from("product-media").remove(keys);
}

const IMAGE_TYPES = new Map([["image/png", "png"], ["image/jpeg", "jpg"], ["image/webp", "webp"]]);

export async function uploadAsset(id: string, formData: FormData) {
  const { email } = await requireAdmin();
  const file = formData.get("file");
  const kind = z.enum(["cover", "screenshot"]).safeParse(formData.get("kind"));
  const alt = String(formData.get("alt") ?? "").slice(0, 200);
  // Validate by declared type and size AND magic bytes (never trust the extension).
  if (!(file instanceof File) || !kind.success || file.size === 0 || file.size > 4 * 1024 * 1024) redirect(`/admin/${id}?error=file`);
  const ext = IMAGE_TYPES.get(file.type);
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isPng = head[0] === 0x89 && head[1] === 0x50;
  const isJpg = head[0] === 0xff && head[1] === 0xd8;
  const isWebp = head[0] === 0x52 && head[8] === 0x57 && head[9] === 0x45;
  if (!ext || !(isPng || isJpg || isWebp)) redirect(`/admin/${id}?error=file`);

  const db = supabaseService();
  const key = `${id}/${randomUUID()}.${ext}`; // server-generated key: no path traversal
  const up = await db.storage.from("product-media").upload(key, file, { contentType: file.type });
  if (up.error) redirect(`/admin/${id}?error=file`);
  const url = db.storage.from("product-media").getPublicUrl(key).data.publicUrl;
  if (kind.data === "cover") {
    const old = await db.from("product_assets").delete().eq("product_id", id).eq("kind", "cover").select("url");
    await removeMedia((old.data ?? []).map((a) => a.url));
  }
  await db.from("product_assets").insert({ product_id: id, kind: kind.data, url, alt });
  await audit(email, "asset.upload", id, { kind: kind.data, size: file.size });
  revalidateCatalog();
  redirect(`/admin/${id}?saved=1`);
}

export async function deleteAsset(id: string, assetId: string) {
  const { email } = await requireAdmin();
  const gone = await supabaseService().from("product_assets").delete().eq("id", assetId).eq("product_id", id).select("url");
  await removeMedia((gone.data ?? []).map((a) => a.url));
  await audit(email, "asset.delete", id, { assetId });
  revalidateCatalog();
  redirect(`/admin/${id}`);
}

export async function signOut() {
  await requireAdmin();
  const { supabaseServer } = await import("@/lib/supabase/server");
  await (await supabaseServer())?.auth.signOut();
  redirect("/login");
}
