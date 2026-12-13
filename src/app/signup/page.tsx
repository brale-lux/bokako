import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { accountsEnabled } from "@/lib/accounts";
import { AuthCard, AuthFields } from "@/components/auth-form";
import { GoogleButton } from "@/components/google-button";
import { privacyReady } from "@/data/site";
import { signUp } from "../auth/actions";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  if (!accountsEnabled) notFound();
  const { error, sent } = await searchParams;
  return (
    <AuthCard
      title="Create account"
      error={error ? "Could not create the account. Use a valid email and a password of at least 10 characters, or try again later." : undefined}
      notice={sent ? "Check your email and open the confirmation link in this browser." : undefined}
    >
      <GoogleButton />
      <form action={signUp}>
        <AuthFields password="new-password" />
        {privacyReady && (
          <p className="mt-4 text-sm text-ink-soft">
            We store your email to manage your account and purchases. See our <Link href="/privacy" className="underline">privacy policy</Link>.
          </p>
        )}
        <button type="submit" className="mt-6 min-h-12 w-full rounded-full bg-lime font-bold">Create account</button>
      </form>
      <p className="mt-4 text-sm font-semibold"><Link href="/login" className="inline-flex min-h-11 items-center underline">I already have an account</Link></p>
    </AuthCard>
  );
}
