import { authField } from "@/components/auth-form";
import { requireCustomer } from "@/lib/auth";
import { updatePassword } from "../../auth/actions";

export default async function PasswordPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireCustomer();
  const { error, saved } = await searchParams;
  return (
    <form action={updatePassword} className="mt-6 max-w-sm rounded-card bg-white p-6 shadow-soft">
      <h1 className="text-2xl font-extrabold">Set a new password</h1>
      {saved && <p role="status" className="mt-4 rounded-xl bg-mint p-3 text-sm">Password updated.</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">Could not update the password. Use at least 10 characters, different from the current one.</p>}
      <label className="mt-4 block text-sm font-bold">New password
        <input name="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={authField} />
      </label>
      <button className="mt-5 min-h-12 rounded-full bg-lime px-8 font-bold">Save password</button>
    </form>
  );
}
