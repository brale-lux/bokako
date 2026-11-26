export const authField = "mt-1 min-h-11 w-full rounded-xl bg-white px-4 ring-1 ring-navy/15";

export function AuthCard({ title, error, notice, children }: {
  title: string; error?: string; notice?: string; children: React.ReactNode;
}) {
  return (
    <section className="px-5 py-16 sm:px-10">
      <div className="mx-auto max-w-sm rounded-card bg-white p-8 shadow-soft">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl bg-mint p-3 text-sm">{notice}</p>}
        {children}
      </div>
    </section>
  );
}

export function AuthFields({ password }: { password?: "current-password" | "new-password" }) {
  return (
    <>
      <label className="mt-6 block text-sm font-bold">Email
        <input name="email" type="email" required autoComplete="email" className={authField} />
      </label>
      {password && (
        <label className="mt-4 block text-sm font-bold">Password{password === "new-password" && " (at least 10 characters)"}
          <input name="password" type="password" required minLength={password === "new-password" ? 10 : 1} maxLength={72} autoComplete={password} className={authField} />
        </label>
      )}
    </>
  );
}
