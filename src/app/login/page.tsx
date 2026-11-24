import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

async function signIn(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const supabase = await supabaseServer();
  if (!supabase || !email || !password) redirect("/login?error=1");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=1");
  redirect("/admin");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const field = "mt-1 min-h-11 w-full rounded-xl bg-white px-4 ring-1 ring-navy/15";
  return (
    <section className="px-5 py-16 sm:px-10">
      <form action={signIn} className="mx-auto max-w-sm rounded-card bg-white p-8 shadow-soft">
        <h1 className="text-3xl font-extrabold">Sign in</h1>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">Sign-in failed. Check your details and try again.</p>}
        <label className="mt-6 block text-sm font-bold">Email
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
        <label className="mt-4 block text-sm font-bold">Password
          <input name="password" type="password" required autoComplete="current-password" className={field} />
        </label>
        <button type="submit" className="mt-6 min-h-12 w-full rounded-full bg-lime font-bold">Sign in</button>
      </form>
    </section>
  );
}
