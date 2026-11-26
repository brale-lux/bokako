"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNext } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";

// Brute-force and mail-flood protection comes from Supabase Auth's built-in rate limits.
const email = z.string().trim().email().max(254);
const newPassword = z.string().min(10).max(72);
// Never derive email link targets from the request Host header.
const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "https://bokako.com";

export async function signIn(formData: FormData) {
  const next = safeNext(String(formData.get("next") ?? ""));
  const parsed = z.object({ email, password: z.string().min(1).max(200) }).safeParse(Object.fromEntries(formData));
  const supabase = await supabaseServer();
  if (!supabase || !parsed.success) redirect("/login?error=1");
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect(`/login?error=1&next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function signInWithGoogle(formData: FormData) {
  const next = safeNext(String(formData.get("next") ?? ""));
  const supabase = await supabaseServer();
  if (!supabase) redirect("/login?error=1");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=1");
  redirect(data.url);
}

export async function signUp(formData: FormData) {
  const parsed = z.object({ email, password: newPassword }).safeParse(Object.fromEntries(formData));
  const supabase = await supabaseServer();
  if (!supabase || !parsed.success) redirect("/signup?error=invalid");
  const { error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=/account` },
  });
  if (error) redirect("/signup?error=failed");
  redirect("/signup?sent=1"); // same answer whether or not the address already exists
}

export async function requestPasswordReset(formData: FormData) {
  const parsed = email.safeParse(formData.get("email"));
  const supabase = await supabaseServer();
  if (supabase && parsed.success) {
    await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${siteUrl()}/auth/callback?next=/account/password`,
    });
  }
  redirect("/forgot-password?sent=1");
}

export async function updatePassword(formData: FormData) {
  const parsed = newPassword.safeParse(formData.get("password"));
  const supabase = await supabaseServer();
  if (!supabase || !parsed.success) redirect("/account/password?error=1");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  redirect(error ? "/account/password?error=1" : "/account/password?saved=1");
}

export async function signOutCustomer() {
  const supabase = await supabaseServer();
  await supabase?.auth.signOut();
  redirect("/login");
}
