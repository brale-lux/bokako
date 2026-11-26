"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { authField } from "@/components/auth-form";
import { createFileUpload, finalizeFileUpload } from "./file-actions";

export function FileUploader({ productId }: { productId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("file") as File;
    const version = String(data.get("version"));
    setBusy(true);
    setMessage("Uploading…");
    try {
      const start = await createFileUpload(productId, file.name, file.size);
      if (!("token" in start) || !start.token || !start.path) return setMessage(start.error ?? "Upload failed.");
      const storage = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        auth: { persistSession: false },
      }).storage.from("product-files");
      const up = await storage.uploadToSignedUrl(start.path, start.token, file);
      if (up.error) return setMessage("Upload failed.");
      const done = await finalizeFileUpload(productId, start.path, version, file.name);
      if (done.error) return setMessage(done.error);
      form.reset();
      setMessage("Uploaded. Publish it to make it downloadable.");
      router.refresh();
    } catch {
      setMessage("Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="block text-sm font-bold">File (.xlsx, .zip or .pdf, max 25 MB)
        <input name="file" type="file" accept=".xlsx,.zip,.pdf" required className={authField} />
      </label>
      <label className="block text-sm font-bold">Version
        <input name="version" required maxLength={30} placeholder="1.0" className={authField} />
      </label>
      <button disabled={busy} className="min-h-11 rounded-full bg-navy px-6 font-bold text-white disabled:opacity-50">Upload</button>
      <p role="status" className="w-full text-sm">{message}</p>
    </form>
  );
}
