import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function ProblemPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return (
    <section className="px-5 py-16 sm:px-10">
      <div role="alert" className="mx-auto max-w-md rounded-card bg-white p-8 text-center shadow-soft">
        <h1 className="text-2xl font-extrabold">Checkout didn&apos;t start</h1>
        <p className="mt-4 text-ink-soft">
          {reason === "limit"
            ? "Too many checkout attempts. Please try again in an hour."
            : "This product can't be bought right now. Nothing was charged."}
        </p>
        <Link href="/products" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-lime px-8 font-bold">Back to products</Link>
      </div>
    </section>
  );
}
