import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { accountsEnabled } from "@/lib/accounts";
import { AuthCard, AuthFields } from "@/components/auth-form";
import { requestPasswordReset } from "../auth/actions";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ForgotPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  if (!accountsEnabled) notFound();
  const { sent } = await searchParams;
  return (
    <AuthCard title="Reset password" notice={sent ? "If that address has an account, a reset link is on its way." : undefined}>
      <form action={requestPasswordReset}>
        <AuthFields />
        <button type="submit" className="mt-6 min-h-12 w-full rounded-full bg-lime font-bold">Send reset link</button>
      </form>
    </AuthCard>
  );
}
