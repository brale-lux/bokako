"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, requireAdmin } from "@/lib/admin";
import { supabaseService } from "@/lib/supabase/admin";

/*
 * Workbooks go straight from the admin's browser to the PRIVATE bucket through a one-time signed
 * upload URL (hosting platforms cap request bodies at a few MB). The server then re-reads the
 * object and validates it before recording it; nothing is downloadable until published.
 * No malware scanner is connected: only upload files you created yourself.
 */
const MAX_BYTES = 25 * 1024 * 1024;
const uuid = z.string().uuid();
const extension = (name: string) => /\.(xlsx|zip|pdf)$/i.exec(name)?.[1].toLowerCase();

export async function createFileUpload(productId: string, filename: string, size: number) {
  await requireAdmin();
  const ext = extension(filename);
  if (!uuid.safeParse(productId).success || !ext || !(size > 0 && size <= MAX_BYTES)) {
    return { error: "Use an .xlsx, .zip or .pdf file up to 25 MB." };
  }
  const path = `${productId}/${randomUUID()}.${ext}`; // server-chosen key
  const { data, error } = await supabaseService().storage.from("product-files").createSignedUploadUrl(path);
  if (error || !data) return { error: "Could not start the upload." };
  return { path, token: data.token };
}

export async function finalizeFileUpload(productId: string, path: string, version: string, originalName: string) {
  const { email } = await requireAdmin();
  const input = z
    .object({
      productId: uuid,
      path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(xlsx|zip|pdf)$/),
      version: z.string().trim().regex(/^[\w.\- ]{1,30}$/),
      originalName: z.string().min(1).max(200),
    })
    .safeParse({ productId, path, version, originalName });
  if (!input.success || !path.startsWith(`${productId}/`)) return { error: "Check the version label (letters, numbers, dots)." };

  const db = supabaseService();
  // Never delete an object that a database row already refers to.
  const { data: known } = await db.from("product_files").select("id").eq("storage_key", path).maybeSingle();
  if (known) return { error: "This upload was already recorded." };

  const bucket = db.storage.from("product-files");
  const { data: blob, error } = await bucket.download(path);
  if (error || !blob) return { error: "Upload not found." };
  const bytes = Buffer.from(await blob.arrayBuffer());
  const isZip = bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  const isPdf = bytes.subarray(0, 5).toString("latin1") === "%PDF-";
  const valid = bytes.length <= MAX_BYTES && (path.endsWith(".pdf") ? isPdf : isZip);
  if (!valid) {
    await bucket.remove([path]);
    return { error: "The file content does not match its type." };
  }

  const insert = await db.from("product_files").insert({
    product_id: productId,
    version: input.data.version,
    storage_key: path,
    original_filename: originalName.replace(/[^\w.\- ()]/g, "_"),
    checksum_sha256: createHash("sha256").update(bytes).digest("hex"),
    size_bytes: bytes.length,
  });
  if (insert.error) {
    await bucket.remove([path]);
    return { error: "Could not save. Is the version label already used for this product?" };
  }
  await audit(email, "file.upload", productId, { version: input.data.version, size: bytes.length });
  revalidatePath(`/admin/${productId}`);
  return { ok: true };
}

export async function publishFile(productId: string, fileId: string, formData: FormData) {
  const { email } = await requireAdmin();
  if (!uuid.safeParse(productId).success || !uuid.safeParse(fileId).success) redirect("/admin");
  const updates = formData.get("buyers_get_updates") === "on";
  const db = supabaseService();
  const { data: file } = await db.from("product_files").select("id").eq("id", fileId).eq("product_id", productId).maybeSingle();
  const error = file ? (await db.rpc("publish_product_file", { p_file: fileId, p_updates: updates })).error : true;
  if (error) redirect(`/admin/${productId}?error=publish`);
  await audit(email, "file.publish", productId, { fileId, buyers_get_updates: updates });
  redirect(`/admin/${productId}?saved=1`);
}

/** Stops all downloads of a version (e.g. a broken file). History is kept. */
export async function withdrawFile(productId: string, fileId: string) {
  const { email } = await requireAdmin();
  if (!uuid.safeParse(productId).success || !uuid.safeParse(fileId).success) redirect("/admin");
  const { error } = await supabaseService()
    .from("product_files")
    .update({ withdrawn: true, is_active: false })
    .eq("id", fileId)
    .eq("product_id", productId);
  if (error) redirect(`/admin/${productId}?error=save`);
  await audit(email, "file.withdraw", productId, { fileId });
  redirect(`/admin/${productId}?saved=1`);
}
