/**
 * Public address of this deployment, for links, redirects and SEO. Server-side only.
 * Never derived from the request Host header. On a Vercel preview it is the branch address, so
 * sign-in and checkout stay on the preview instead of jumping to the live site.
 */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  if (env.VERCEL_ENV === "preview" && env.VERCEL_BRANCH_URL) return `https://${env.VERCEL_BRANCH_URL}`;
  return "https://bokako.com";
}
