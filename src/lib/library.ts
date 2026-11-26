import "server-only";
import { accessibleFiles, isEntitlementValid, type EntitlementLike, type FileLike } from "@/lib/access";
import { supabaseService } from "@/lib/supabase/admin";

export type LibraryFile = FileLike & {
  product_id: string;
  version: string;
  original_filename: string;
  size_bytes: number | null;
  storage_key: string; // server only: never pass to a client component or render it
};

export type LibraryItem = {
  entitlementId: string;
  productId: string;
  title: string;
  files: LibraryFile[];
};

/**
 * The downloads a customer owns right now. Uses the service role (file rows have no client
 * policy), so `customerId` MUST come from the verified session, never from request input.
 */
export async function getLibrary(customerId: string): Promise<LibraryItem[]> {
  const db = supabaseService();
  const ents = await db
    .from("entitlements")
    .select("id,product_id,status,revoked_at,valid_from,valid_until,products(title)")
    .eq("customer_id", customerId)
    .order("valid_from");
  if (ents.error) throw new Error("Could not load your purchases");
  const valid = ents.data.filter((e) => isEntitlementValid(e as EntitlementLike));
  if (!valid.length) return [];

  const files = await db
    .from("product_files")
    .select("id,product_id,version,original_filename,size_bytes,storage_key,published_at,withdrawn,buyers_get_updates,is_active")
    .in("product_id", valid.map((e) => e.product_id));
  if (files.error) throw new Error("Could not load your files");

  // One entry per product; the earliest purchase defines the purchased version.
  const seen = new Set<string>();
  return valid
    .filter((e) => !seen.has(e.product_id) && !!seen.add(e.product_id))
    .map((e) => ({
      entitlementId: e.id,
      productId: e.product_id,
      title: (e.products as unknown as { title: string } | null)?.title ?? "Product",
      files: accessibleFiles(
        (files.data as LibraryFile[]).filter((f) => f.product_id === e.product_id),
        e.valid_from,
      ),
    }));
}
