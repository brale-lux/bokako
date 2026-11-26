import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { getLibrary } from "@/lib/library";

export default async function AccountPage() {
  const { customerId, supabase } = await requireCustomer();
  const [library, subs] = await Promise.all([
    getLibrary(customerId),
    supabase.from("subscriptions").select("id", { count: "exact", head: true }).in("status", ["active", "trialing"]),
  ]);
  const cards = [
    { href: "/account/downloads", label: "Downloadable products", value: library.length },
    { href: "/account/subscriptions", label: "Active subscriptions", value: subs.count ?? 0 },
  ];
  return (
    <>
      <h1 className="mt-8 text-3xl font-extrabold">My account</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="rounded-card bg-white p-6 shadow-soft transition hover:shadow-lift">
            <p className="text-4xl font-extrabold">{c.value}</p>
            <p className="mt-1 font-semibold text-ink-soft">{c.label}</p>
          </Link>
        ))}
      </div>
      <p className="mt-6"><Link href="/products" className="inline-flex min-h-11 items-center font-bold underline">Browse products</Link></p>
    </>
  );
}
