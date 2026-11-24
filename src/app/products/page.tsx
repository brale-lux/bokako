import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = {
  title: "Products",
  description: "Excel templates and calculators for clearer numbers and better decisions.",
  alternates: { canonical: "/products" },
};

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 100);
  const category = one(sp.category);
  const type = one(sp.type);
  const sort = one(sp.sort);

  const { products, categories } = await getCatalog();
  const needle = q.toLowerCase();
  const visible = products
    .filter((p) => (!category || p.category === category) && (!type || p.productType === type || (type === "excel_download" && !p.productType)))
    .filter((p) => !needle || [p.title, p.shortDescription, p.fullDescription].some((t) => t.toLowerCase().includes(needle)))
    .sort((a, b) =>
      sort === "name" ? a.title.localeCompare(b.title) : sort === "price" ? (a.priceEUR ?? Infinity) - (b.priceEUR ?? Infinity) : 0,
    );

  const field = "min-h-11 rounded-full bg-white px-4 text-sm ring-1 ring-navy/15";
  return (
    <section aria-labelledby="products-title" className="px-5 py-12 sm:px-10">
      <div className="mx-auto max-w-[1240px]">
        <h1 id="products-title" className="text-4xl font-extrabold tracking-tight">Products</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Excel downloads and online tools for clearer numbers.</p>

        <form method="get" role="search" className="mt-8 flex flex-wrap gap-3">
          <label className="sr-only" htmlFor="q">Search products</label>
          <input id="q" name="q" defaultValue={q} placeholder="Search products" className={`${field} min-w-60 flex-1`} />
          <label className="sr-only" htmlFor="category">Category</label>
          <select id="category" name="category" defaultValue={category} className={field}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <label className="sr-only" htmlFor="type">Type</label>
          <select id="type" name="type" defaultValue={type} className={field}>
            <option value="">All types</option>
            <option value="excel_download">Excel Download</option>
            <option value="subscription">Online Subscription</option>
          </select>
          <label className="sr-only" htmlFor="sort">Sort</label>
          <select id="sort" name="sort" defaultValue={sort} className={field}>
            <option value="">Featured order</option>
            <option value="name">Name</option>
            <option value="price">Price</option>
          </select>
          <button type="submit" className="min-h-11 rounded-full bg-navy px-6 text-sm font-bold text-white hover:bg-teal">Apply</button>
        </form>

        <p className="sr-only" aria-live="polite">{visible.length} products shown</p>
        {visible.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="mt-8 rounded-card bg-white p-10 text-center shadow-soft">
            <p className="text-lg font-bold">No products match.</p>
            <Link href="/products" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-lime px-6 font-bold">Show all products</Link>
          </div>
        )}
      </div>
    </section>
  );
}
