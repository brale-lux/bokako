import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, requireAdmin } from "@/lib/admin";
import { syncCheckoutSession } from "@/lib/fulfilment";
import { supabaseService } from "@/lib/supabase/admin";

/** Re-reads one order from Stripe: repairs anything a missed webhook left behind. */
async function resync(orderId: string) {
  "use server";
  const { email } = await requireAdmin();
  if (!z.string().uuid().safeParse(orderId).success) redirect("/admin/orders");
  const { data } = await supabaseService().from("orders").select("stripe_checkout_session_id").eq("id", orderId).single();
  let ok = false;
  try {
    if (data) {
      await syncCheckoutSession(data.stripe_checkout_session_id);
      ok = true;
    }
  } catch {
    /* reported below */
  }
  if (ok) await audit(email, "order.resync", orderId);
  revalidatePath("/admin/orders");
  redirect(`/admin/orders?${ok ? "saved" : "error"}=1`);
}

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;
  // Read-only history. Refunds are made in the Stripe Dashboard and flow back through webhooks.
  const { data: orders } = await supabaseService()
    .from("orders")
    .select("id,created_at,amount_total,tax_amount,currency,status,customers(email),order_items(products(title))")
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <>
      <h1 className="mt-8 text-3xl font-extrabold">Orders</h1>
      <p className="mt-2 text-sm text-ink-soft">Latest 100. Refund in the Stripe Dashboard; the status updates here automatically.</p>
      {saved && <p role="status" className="mt-4 rounded-xl bg-mint p-3 text-sm">Updated from Stripe.</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">Could not read this order from Stripe.</p>}
      <div className="mt-6 overflow-x-auto rounded-card bg-white shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="bg-canvas"><tr>{["Date", "Customer", "Product", "Total", "Status", ""].map((h, i) => <th key={i} className="p-4">{h}</th>)}</tr></thead>
          <tbody>
            {(orders ?? []).map((o) => {
              const row = o as unknown as { customers: { email: string } | null; order_items: { products: { title: string } | null }[] };
              return (
                <tr key={o.id} className="border-t border-navy/5">
                  <td className="p-4">{new Date(o.created_at).toLocaleDateString("en-GB")}</td>
                  <td className="p-4">{row.customers?.email}</td>
                  <td className="p-4">{row.order_items.map((i) => i.products?.title).join(", ")}</td>
                  <td className="p-4">{(o.amount_total / 100).toFixed(2)} {o.currency}</td>
                  <td className="p-4">{o.status.replace("_", " ")}</td>
                  <td className="p-4">
                    <form action={resync.bind(null, o.id)}><button className="min-h-11 font-bold underline">Re-sync</button></form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
