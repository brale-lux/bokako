import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { supabaseService } from "@/lib/supabase/admin";
import { paymentsEnabled } from "@/lib/stripe";
import { FilesSection } from "../files-section";
import { deleteAsset, setPrice, updateProduct, uploadAsset } from "../actions";

type SP = Promise<{ saved?: string; error?: string }>;

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { saved, error } = await searchParams;

  const db = supabaseService();
  const [{ data: p }, { data: cats }, { data: assets }, { data: price }] = await Promise.all([
    db.from("products").select("*").eq("id", id).maybeSingle(),
    db.from("categories").select("id,label").order("sort_order"),
    db.from("product_assets").select("id,kind,url,alt").eq("product_id", id).order("sort_order"),
    db.from("prices").select("amount_cents,tax_behavior,stripe_price_id").eq("product_id", id).eq("is_active", true).is("billing_interval", null).maybeSingle(),
  ]);
  if (!p) notFound();

  const field = "mt-1 min-h-11 w-full rounded-xl bg-white px-4 py-2 ring-1 ring-navy/15";
  const lbl = "block text-sm font-bold";
  const faqText = ((p.faqs ?? []) as { q: string; a: string }[]).map((f) => `${f.q} | ${f.a}`).join("\n");

  return (
    <div className="mt-6 space-y-8">
      <Link href="/admin" className="inline-flex min-h-11 items-center font-semibold underline">← Products</Link>
      <h1 className="text-3xl font-extrabold">{p.title}</h1>
      {saved && <p role="status" className="rounded-xl bg-mint p-3 text-sm">Saved.</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">Could not save ({error}). Check the values and try again.</p>}

      <form action={updateProduct.bind(null, id)} className="grid gap-4 rounded-card bg-white p-6 shadow-soft sm:grid-cols-2">
        <label className={lbl}>Title<input name="title" defaultValue={p.title} required className={field} /></label>
        <label className={lbl}>Slug<input name="slug" defaultValue={p.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={field} /></label>
        <label className={lbl}>Status
          <select name="status" defaultValue={p.status} className={field}>
            <option value="draft">Draft (hidden)</option>
            <option value="coming_soon">Coming soon</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label className={lbl}>Type
          <select name="product_type" defaultValue={p.product_type} className={field}>
            <option value="excel_download">Excel download</option>
            <option value="subscription">Online subscription</option>
          </select>
        </label>
        <label className={lbl}>Category
          <select name="category_id" defaultValue={p.category_id ?? ""} className={field}>
            {(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label className={lbl}>Sort order<input name="sort_order" type="number" min={0} defaultValue={p.sort_order} className={field} /></label>
        <label className={`${lbl} sm:col-span-2`}>Short description<input name="short_description" defaultValue={p.short_description} className={field} /></label>
        <label className={`${lbl} sm:col-span-2`}>Description<textarea name="description" defaultValue={p.description} rows={5} className={field} /></label>
        <label className={lbl}>File format<input name="file_format" defaultValue={p.file_format} className={field} /></label>
        <label className={lbl}>Supported Excel versions<input name="supported_excel" defaultValue={p.supported_excel} className={field} /></label>
        <label className={`${lbl} sm:col-span-2`}>Features (one per line)<textarea name="features" defaultValue={(p.features ?? []).join("\n")} rows={4} className={field} /></label>
        <label className={`${lbl} sm:col-span-2`}>FAQs (one per line: Question | Answer)<textarea name="faqs" defaultValue={faqText} rows={4} className={field} /></label>
        <label className={`${lbl} sm:col-span-2`}>License terms<textarea name="license_terms" defaultValue={p.license_terms} rows={3} className={field} /></label>
        <label className={`${lbl} sm:col-span-2`}>Tax note (shown to buyers; confirm with your adviser)<input name="tax_note" defaultValue={p.tax_note} className={field} /></label>
        <label className={lbl}>Demo video URL (https)<input name="demo_video_url" type="url" defaultValue={p.demo_video_url ?? ""} className={field} /></label>
        <label className={lbl}>SEO title<input name="seo_title" defaultValue={p.seo_title ?? ""} className={field} /></label>
        <label className={`${lbl} sm:col-span-2`}>SEO description<input name="seo_description" defaultValue={p.seo_description ?? ""} className={field} /></label>
        <label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" name="featured" defaultChecked={p.featured} className="size-5" /> Featured</label>
        <div className="sm:col-span-2"><button className="min-h-12 rounded-full bg-lime px-8 font-bold">Save product</button></div>
      </form>

      <section aria-labelledby="price-h" className="rounded-card bg-white p-6 shadow-soft">
        <h2 id="price-h" className="text-xl font-extrabold">One-time price (EUR)</h2>
        <p className="mt-1 text-sm text-ink-soft">{price?.stripe_price_id
            ? "Linked to Stripe. Customers can buy once the product is Published and a file is active."
            : paymentsEnabled()
              ? "Not linked to Stripe yet: press Set price to create it."
              : "Display price only: Stripe is not configured."}{" "}
          Changing the amount keeps the previous price as history.</p>
        <form action={setPrice.bind(null, id)} className="mt-4 flex flex-wrap items-end gap-3">
          <label className={lbl}>Amount<input name="amount" type="number" step="0.01" min={0} defaultValue={price ? price.amount_cents / 100 : ""} required className={field} /></label>
          <label className={lbl}>Tax
            <select name="tax_behavior" defaultValue={price?.tax_behavior ?? "unspecified"} className={field}>
              <option value="unspecified">Not decided</option>
              <option value="inclusive">Tax inclusive</option>
              <option value="exclusive">Tax exclusive</option>
            </select>
          </label>
          <button className="min-h-11 rounded-full bg-navy px-6 font-bold text-white">Set price</button>
        </form>
      </section>

      <FilesSection productId={id} />

      <section aria-labelledby="media-h" className="rounded-card bg-white p-6 shadow-soft">
        <h2 id="media-h" className="text-xl font-extrabold">Images</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {(assets ?? []).map((a) => (
            <li key={a.id} className="rounded-2xl p-3 ring-1 ring-navy/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.url} alt={a.alt} className="aspect-video w-full rounded-xl object-cover" />
              <p className="mt-2 text-xs font-bold">{a.kind}</p>
              <form action={deleteAsset.bind(null, id, a.id)}><button className="min-h-11 text-sm font-bold underline">Remove</button></form>
            </li>
          ))}
        </ul>
        <form action={uploadAsset.bind(null, id)} className="mt-4 flex flex-wrap items-end gap-3">
          <label className={lbl}>Image (PNG, JPG or WebP, max 4 MB)<input name="file" type="file" accept="image/png,image/jpeg,image/webp" required className={field} /></label>
          <label className={lbl}>Type
            <select name="kind" className={field}><option value="screenshot">Screenshot</option><option value="cover">Cover (replaces existing)</option></select>
          </label>
          <label className={lbl}>Alt text<input name="alt" className={field} /></label>
          <button className="min-h-11 rounded-full bg-navy px-6 font-bold text-white">Upload</button>
        </form>
      </section>
    </div>
  );
}
