import { signInWithGoogle } from "@/app/auth/actions";

/** True once the Google provider is switched on in Supabase, so the button never leads to an error. */
async function googleEnabled() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, next: { revalidate: 60 } });
    return res.ok && (await res.json()).external?.google === true;
  } catch {
    return false;
  }
}

export async function GoogleButton({ next = "/account" }: { next?: string }) {
  if (!(await googleEnabled())) return null;
  return (
    <form action={signInWithGoogle} className="mt-6">
      <input type="hidden" name="next" value={next} />
      <button type="submit" className="min-h-12 w-full rounded-full bg-white font-bold ring-1 ring-navy/20 hover:bg-canvas">
        Continue with Google
      </button>
      <p aria-hidden className="mt-4 text-center text-sm text-ink-soft">or use your email</p>
    </form>
  );
}
