import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { email } = await requireAdmin(); // layouts don't cover server actions: each action re-checks
  return (
    <div className="px-5 py-8 sm:px-10">
      <div className="mx-auto max-w-[1100px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-4">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/admin" className="text-xl font-extrabold">Bokako admin</Link>
            <Link href="/admin/orders" className="inline-flex min-h-11 items-center text-sm font-bold underline">Orders</Link>
          </div>
          <form action={signOut} className="flex items-center gap-3 text-sm">
            <span className="text-ink-soft">{email}</span>
            <button className="min-h-11 rounded-full px-4 font-bold ring-1 ring-navy/20">Sign out</button>
          </form>
        </div>
        {children}
      </div>
    </div>
  );
}
