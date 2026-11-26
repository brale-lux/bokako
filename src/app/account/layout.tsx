import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { signOutCustomer } from "../auth/actions";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

const links = [
  ["/account", "Overview"],
  ["/account/downloads", "Downloads"],
  ["/account/subscriptions", "Subscriptions"],
  ["/account/orders", "Orders"],
  ["/account/password", "Password"],
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { email } = await requireCustomer(); // pages re-check too
  return (
    <div className="px-5 py-8 sm:px-10">
      <div className="mx-auto max-w-[1100px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-4">
          <nav aria-label="Account" className="flex flex-wrap gap-1">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold hover:bg-white">{label}</Link>
            ))}
          </nav>
          <form action={signOutCustomer} className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-ink-soft">{email}</span>
            <button className="min-h-11 rounded-full px-4 font-bold ring-1 ring-navy/20">Sign out</button>
          </form>
        </div>
        {children}
      </div>
    </div>
  );
}
