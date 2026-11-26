/** Pure access rules (no imports) so they can be unit-tested directly. */

export type EntitlementLike = {
  status: string;
  revoked_at: string | null;
  valid_from: string;
  valid_until: string | null;
};

export type FileLike = {
  id: string;
  published_at: string | null;
  withdrawn: boolean;
  buyers_get_updates: boolean;
  is_active: boolean;
};

export function isEntitlementValid(e: EntitlementLike, now = new Date()) {
  return (
    e.status === "active" &&
    !e.revoked_at &&
    new Date(e.valid_from) <= now &&
    (!e.valid_until || new Date(e.valid_until) > now)
  );
}

/**
 * Which versions a buyer may download:
 *  - the newest version that was published at the time of purchase,
 *  - plus later versions that were published with "previous buyers get updates",
 *  - if nothing was published yet at purchase time, the current active version.
 * Unpublished and withdrawn files are never downloadable.
 */
export function accessibleFiles<F extends FileLike>(files: F[], purchasedAt: string): F[] {
  const bought = new Date(purchasedAt);
  const published = files
    .filter((f) => f.published_at && !f.withdrawn)
    .sort((a, b) => new Date(b.published_at!).getTime() - new Date(a.published_at!).getTime());
  const atPurchase = published.find((f) => new Date(f.published_at!) <= bought);
  const updates = published.filter((f) => new Date(f.published_at!) > bought && f.buyers_get_updates);
  if (atPurchase) return [...updates, atPurchase];
  const current = published.find((f) => f.is_active);
  return current && !updates.includes(current) ? [current, ...updates] : updates;
}

/** Only same-site relative paths: blocks open redirects through ?next=. */
export function safeNext(next: string | null | undefined, fallback = "/account") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : fallback;
}
