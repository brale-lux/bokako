import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { legalReady } from "@/data/site";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bokako.com";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalog();
  return [
    "",
    "/products",
    ...(legalReady ? ["/privacy", "/terms", "/refunds"] : []),
    ...products.map((p) => `/products/${p.slug}`),
  ].map((path) => ({ url: `${base}${path}` }));
}
