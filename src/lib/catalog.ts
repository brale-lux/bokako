import {
  categories as staticCategories,
  products as staticProducts,
  type Category,
  type CategoryId,
  type Product,
} from "@/data/products";
import { paymentsEnabled } from "@/lib/stripe";
import { supabasePublic } from "@/lib/supabase/public";

/**
 * Public catalogue. Reads the database when Supabase is configured, otherwise (or on any
 * error) falls back to the static file, so the live site never breaks during the transition.
 * Only published / coming_soon rows are ever visible (enforced by RLS too).
 */
type Row = {
  id: string; slug: string; title: string; short_description: string; description: string;
  category_id: string | null; product_type: "excel_download" | "subscription";
  status: "published" | "coming_soon"; file_format: string; supported_excel: string;
  license_terms: string; tax_note: string; features: string[]; faqs: { q: string; a: string }[];
  demo_video_url: string | null; featured: boolean;
  product_assets: { kind: string; url: string; sort_order: number }[];
  prices: { amount_cents: number; currency: string; billing_interval: string | null; is_active: boolean; stripe_price_id: string | null }[];
};

export async function getCatalog(): Promise<{ products: Product[]; categories: Category[] }> {
  const db = supabasePublic();
  if (!db) return { products: staticProducts, categories: staticCategories };
  try {
    const [cats, prods] = await Promise.all([
      db.from("categories").select("id,label,tagline").order("sort_order"),
      db
        .from("products")
        .select("*, product_assets(kind,url,sort_order), prices(amount_cents,currency,billing_interval,is_active,stripe_price_id)")
        .order("sort_order"),
    ]);
    if (cats.error || prods.error || !prods.data?.length) throw cats.error ?? prods.error ?? new Error("empty");
    const products = (prods.data as Row[]).map((r): Product => {
      const assets = [...r.product_assets].sort((a, b) => a.sort_order - b.sort_order);
      const oneTime = r.prices.find((p) => p.is_active && p.billing_interval === null && p.currency === "EUR");
      const cover = assets.find((a) => a.kind === "cover");
      const buyable =
        paymentsEnabled() && r.status === "published" && r.product_type === "excel_download" && !!oneTime?.stripe_price_id;
      return {
        id: r.id,
        slug: r.slug,
        title: r.title,
        category: (r.category_id ?? "finance-planning") as CategoryId,
        shortDescription: r.short_description,
        fullDescription: r.description || r.short_description,
        priceEUR: oneTime ? oneTime.amount_cents / 100 : null,
        coverImage: cover?.url ?? "",
        screenshots: assets.filter((a) => a.kind === "screenshot").map((a) => a.url),
        features: r.features ?? [],
        fileFormat: r.file_format,
        checkoutUrl: "",
        buyable,
        status: buyable ? "available" : "coming-soon",
        featured: r.featured,
        productType: r.product_type,
        supportedExcel: r.supported_excel,
        licenseTerms: r.license_terms,
        taxNote: r.tax_note,
        faqs: r.faqs ?? [],
        demoVideoUrl: r.demo_video_url ?? undefined,
      };
    });
    return { products, categories: cats.data as Category[] };
  } catch {
    return { products: staticProducts, categories: staticCategories };
  }
}

export async function getProductBySlug(slug: string) {
  return (await getCatalog()).products.find((p) => p.slug === slug);
}
