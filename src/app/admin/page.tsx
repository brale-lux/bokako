import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { supabaseService } from "@/lib/supabase/admin";
import { createProduct } from "./actions";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { error } = await searchParams;
  const { data: products } = await supabaseService()
    .from("products")
    .select("id,slug,title,status,product_type,sort_order")
    .order("sort_order");
  const field = "min-h-11 rounded-xl bg-white px-4 ring-1 ring-navy/15";

  return (
    <>
      <h1 className="mt-8 text-3xl font-extrabold">Products</h1>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">Could not create the product. Check the title and slug (lowercase, hyphens; must be unique).</p>}
      <div className="mt-6 overflow-x-auto rounded-card bg-white shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="bg-canvas"><tr><th className="p-4">Title</th><th className="p-4">Type</th><th className="p-4">Status</th><th className="p-4"><span className="sr-only">Edit</span></th></tr></thead>
          <tbody>
            {(products ?? []).map((p) => (
              <tr key={p.id} className="border-t border-navy/5">
                <td className="p-4 font-semibold">{p.title}</td>
                <td className="p-4">{p.product_type === "subscription" ? "Subscription" : "Excel download"}</td>
                <td className="p-4">{p.status}</td>
                <td className="p-4"><Link href={`/admin/${p.id}`} className="inline-flex min-h-11 items-center font-bold underline">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form action={createProduct} className="mt-8 flex flex-wrap items-end gap-3 rounded-card bg-white p-6 shadow-soft">
        <label className="text-sm font-bold">Title<input name="title" required className={`${field} mt-1 block`} /></label>
        <label className="text-sm font-bold">Slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={`${field} mt-1 block`} /></label>
        <button className="min-h-11 rounded-full bg-lime px-6 font-bold">Create draft</button>
      </form>
    </>
  );
}
