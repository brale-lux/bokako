import { requireCustomer } from "@/lib/auth";

export default async function SubscriptionsPage() {
  const { supabase } = await requireCustomer();
  const { data: subs, error } = await supabase
    .from("subscriptions")
    .select("id,status,current_period_end,cancel_at_period_end");
  if (error) throw new Error("Could not load subscriptions");
  return (
    <>
      <h1 className="mt-8 text-3xl font-extrabold">Subscriptions</h1>
      {subs.length === 0 ? (
        <p className="mt-6 rounded-card bg-white p-8 shadow-soft">You have no subscriptions.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {subs.map((s) => (
            <li key={s.id} className="rounded-card bg-white p-6 shadow-soft">
              <p className="font-bold">{s.status}</p>
              {s.current_period_end && (
                <p className="text-sm text-ink-soft">
                  {s.cancel_at_period_end ? "Ends" : "Renews"} {new Date(s.current_period_end).toLocaleDateString("en-GB")}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
