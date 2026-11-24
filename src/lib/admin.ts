import "server-only";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/admin";

function allowlist() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Server-side admin gate. Verifies the session with Supabase (getUser validates the JWT
 * remotely, not just the cookie) and the email allowlist. Anyone else gets a 404, so /admin
 * does not reveal itself. Call at the top of every admin page AND every admin server action.
 */
export async function requireAdmin() {
  const supabase = await supabaseServer();
  if (!supabase) notFound();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email || !data.user?.email_confirmed_at || !allowlist().includes(email)) notFound();
  return { email };
}

export async function audit(actor: string, action: string, target: string, summary: Record<string, unknown> = {}) {
  // Callers pass already-sanitised summaries (field names / ids, never secrets).
  await supabaseService().from("admin_audit_log").insert({ actor_email: actor, action, target, summary });
}
