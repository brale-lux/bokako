import "server-only";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/admin";

/** The verified, email-confirmed user of this request, or null. */
export async function getVerifiedUser() {
  const supabase = await supabaseServer();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  const u = data.user;
  return u?.email && u.email_confirmed_at ? { id: u.id, email: u.email, supabase } : null;
}

/** Maps the auth user to the internal customer row (created on first use). */
export async function ensureCustomer(authUserId: string, email: string) {
  const { data, error } = await supabaseService()
    .from("customers")
    .upsert({ auth_user_id: authUserId, email }, { onConflict: "auth_user_id" })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not load the customer record");
  return data.id as string;
}

/** For account pages: signed-in user plus customer id, or redirect to sign-in. */
export async function requireCustomer() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login?next=/account");
  return { ...user, customerId: await ensureCustomer(user.id, user.email) };
}
