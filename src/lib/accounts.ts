/**
 * Customer accounts need Supabase. Where it is not configured, the site is a catalogue only and
 * offers no sign-in. Both values are public and inlined at build time, so client code can use this.
 */
export const accountsEnabled = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
