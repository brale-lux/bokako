import { requireCustomer } from "@/lib/auth";
import { getLibrary } from "@/lib/library";

export default async function DownloadsPage() {
  const { customerId } = await requireCustomer();
  const library = await getLibrary(customerId);
  return (
    <>
      <h1 className="mt-8 text-3xl font-extrabold">Downloads</h1>
      {library.length === 0 ? (
        <p className="mt-6 rounded-card bg-white p-8 shadow-soft">You don&apos;t have any downloads yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {library.map((item) => (
            <li key={item.productId} className="rounded-card bg-white p-6 shadow-soft">
              <h2 className="text-xl font-extrabold">{item.title}</h2>
              {item.files.length === 0 ? (
                <p className="mt-2 text-sm text-ink-soft">No file is available yet.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {item.files.map((f) => (
                    <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                      <span>Version {f.version} · {f.original_filename}</span>
                      {/* Plain anchor: Link would prefetch and use up download allowance. */}
                      <a href={`/api/download/${f.id}`} className="inline-flex min-h-11 items-center rounded-full bg-lime px-6 font-bold">Download</a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
