import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";

/** Landing point for email confirmation and password-reset links (PKCE code exchange). */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const supabase = await supabaseServer();
  const ok = !!code && !!supabase && !(await supabase.auth.exchangeCodeForSession(code)).error;
  return NextResponse.redirect(new URL(ok ? next : "/login?error=link", request.url));
}
