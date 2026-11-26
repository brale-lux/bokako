import { supabaseService } from "@/lib/supabase/admin";
import { publishFile, withdrawFile } from "./file-actions";
import { FileUploader } from "./file-uploader";

/** Rendered only from the admin edit page, after requireAdmin(). Storage keys are never selected. */
export async function FilesSection({ productId }: { productId: string }) {
  const { data: files, error } = await supabaseService()
    .from("product_files")
    .select("id,version,original_filename,size_bytes,is_active,buyers_get_updates,published_at,withdrawn")
    .eq("product_id", productId)
    .order("released_at", { ascending: false });

  return (
    <section aria-labelledby="files-h" className="rounded-card bg-white p-6 shadow-soft">
      <h2 id="files-h" className="text-xl font-extrabold">Paid files (private)</h2>
      {error ? (
        <p role="alert" className="mt-3 text-sm">Apply the migration <code>20261126000003_file_publishing.sql</code> to manage files.</p>
      ) : (
        <>
          <ul className="mt-4 space-y-3">
            {(files ?? []).map((f) => (
              <li key={f.id} className="rounded-2xl p-4 text-sm ring-1 ring-navy/10">
                <p className="font-bold">
                  Version {f.version} · {f.original_filename} · {Math.ceil((f.size_bytes ?? 0) / 1024)} KB ·{" "}
                  {f.withdrawn ? "Withdrawn" : f.is_active ? "Active" : f.published_at ? "Previous" : "Not published"}
                </p>
                {!f.withdrawn && (
                  <div className="mt-2 flex flex-wrap items-center gap-4">
                    <form action={publishFile.bind(null, productId, f.id)} className="flex flex-wrap items-center gap-3">
                      <label className="flex min-h-11 items-center gap-2">
                        <input type="checkbox" name="buyers_get_updates" defaultChecked={f.buyers_get_updates} className="size-5" />
                        Previous buyers get this version
                      </label>
                      <button className="min-h-11 rounded-full bg-lime px-5 font-bold">{f.is_active ? "Save" : "Publish"}</button>
                    </form>
                    <form action={withdrawFile.bind(null, productId, f.id)}>
                      <button className="min-h-11 font-bold underline">Withdraw (stops downloads)</button>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <FileUploader productId={productId} />
        </>
      )}
    </section>
  );
}
