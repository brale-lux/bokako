import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ensureCustomer, getVerifiedUser } from "@/lib/auth";
import { getLibrary } from "@/lib/library";
import { supabaseService } from "@/lib/supabase/admin";

const HOURLY_LIMIT = 20;
const noStore = { "Cache-Control": "private, no-store" };
const reply = (status: number, message: string) => new NextResponse(message, { status, headers: noStore });

/** Authenticate -> verify entitlement and file -> rate limit -> record -> 60-second signed URL. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  const user = await getVerifiedUser();
  if (!user) return reply(401, "Please sign in to download.");
  if (!z.string().uuid().safeParse(fileId).success) return reply(404, "Not found");

  const customerId = await ensureCustomer(user.id, user.email);
  const item = (await getLibrary(customerId)).find((i) => i.files.some((f) => f.id === fileId));
  const file = item?.files.find((f) => f.id === fileId);
  // Same answer for "does not exist" and "not yours".
  if (!item || !file) return reply(404, "Not found");

  const db = supabaseService();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  // Soft limit: parallel requests may overshoot slightly.
  const recent = await db
    .from("download_events")
    .select("id,entitlements!inner(customer_id)", { count: "exact", head: true })
    .eq("entitlements.customer_id", customerId)
    .gte("created_at", since);
  if (recent.error) return reply(503, "Downloads are temporarily unavailable.");
  if ((recent.count ?? 0) >= HOURLY_LIMIT) return reply(429, "Too many downloads. Try again in an hour.");

  const signed = await db.storage.from("product-files").createSignedUrl(file.storage_key, 60, { download: file.original_filename });
  if (signed.error || !signed.data) return reply(503, "Downloads are temporarily unavailable.");
  const logged = await db.from("download_events").insert({ entitlement_id: item.entitlementId, file_id: file.id });
  if (logged.error) return reply(503, "Downloads are temporarily unavailable.");

  return NextResponse.redirect(signed.data.signedUrl, { status: 302, headers: noStore });
}
