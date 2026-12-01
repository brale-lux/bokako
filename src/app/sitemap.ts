import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { legalReady } from "@/data/site";
import { siteUrl } from "@/lib/site-url";

const base = siteUrl();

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
