import { requireCustomer } from "@/lib/auth";

const money = (cents: number, currency: string) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency }).format(cents / 100);

export default async function OrdersPage() {
  const { supabase } = await requireCustomer();
  // Session client: row-level security limits this to the signed-in customer.
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id,created_at,amount_total,tax_amount,currency,status,receipt_url")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load orders");
  return (
    <>
      <h1 className="mt-8 text-3xl font-extrabold">Orders</h1>
      {orders.length === 0 ? (
        <p className="mt-6 rounded-card bg-white p-8 shadow-soft">No orders yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-card bg-white shadow-soft">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas"><tr>{["Date", "Total", "Tax", "Status", "Receipt"].map((h) => <th key={h} className="p-4">{h}</th>)}</tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-navy/5">
                  <td className="p-4">{new Date(o.created_at).toLocaleDateString("en-GB")}</td>
                  <td className="p-4">{money(o.amount_total, o.currency)}</td>
                  <td className="p-4">{money(o.tax_amount, o.currency)}</td>
                  <td className="p-4">{o.status.replace("_", " ")}</td>
                  <td className="p-4">
                    {o.receipt_url && <a href={o.receipt_url} target="_blank" rel="noopener noreferrer" className="font-bold underline">View</a>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
