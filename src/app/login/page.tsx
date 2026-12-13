import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { accountsEnabled } from "@/lib/accounts";
import { AuthCard, AuthFields } from "@/components/auth-form";
import { GoogleButton } from "@/components/google-button";
import { safeNext } from "@/lib/access";
import { signIn } from "../auth/actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  if (!accountsEnabled) notFound();
  const { error, next } = await searchParams;
  const message =
    error === "link" ? "That link is invalid or has expired. Open it in the same browser you requested it from, or request a new one."
    : error ? "Sign-in failed. Check your details, and confirm your email address if you just signed up."
    : undefined;
  return (
    <AuthCard title="Sign in" error={message}>
      <GoogleButton next={safeNext(next)} />
      <form action={signIn}>
        <input type="hidden" name="next" value={safeNext(next)} />
        <AuthFields password="current-password" />
        <button type="submit" className="mt-6 min-h-12 w-full rounded-full bg-lime font-bold">Sign in</button>
      </form>
      <p className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-semibold">
        <Link href="/signup" className="inline-flex min-h-11 items-center underline">Create account</Link>
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center underline">Forgot password?</Link>
      </p>
    </AuthCard>
  );
}
