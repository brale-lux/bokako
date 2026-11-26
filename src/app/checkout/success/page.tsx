import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Order received", robots: { index: false } };

/** Informational only: access is granted solely by the verified Stripe webhook. */
export default function SuccessPage() {
  return (
    <section className="px-5 py-16 sm:px-10">
      <div className="mx-auto max-w-md rounded-card bg-white p-8 text-center shadow-soft">
        <h1 className="text-3xl font-extrabold">Thank you</h1>
        <p className="mt-4 text-ink-soft">
          Once your payment is confirmed, your download appears in your account. This usually takes a few seconds; some
          payment methods take longer.
        </p>
        <Link href="/account/downloads" prefetch={false} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-lime px-8 font-bold">
          Go to my downloads
        </Link>
      </div>
    </section>
  );
}
