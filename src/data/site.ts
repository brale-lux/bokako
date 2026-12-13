/**
 * Who runs the site. Shown on the policy pages and in the footer. Leave a value empty until it is
 * real: empty values show as highlighted [fields] in drafts and are never published.
 */
export const operator = {
  name: "Brale", // your full legal name, or the business name once registered
  email: "support@bokako.com", // contact address for support and privacy requests
  country: "Luxembourg", // country you operate from
  address: "", // postal address, needed before selling
  registration: "", // business / VAT number, needed before selling
};

/**
 * Flip to true ONLY before live selling: all fields above are filled in, the policy texts are
 * reviewed, the consent migration is applied, and order emails work (RESEND_API_KEY, EMAIL_FROM):
 * without that confirmation buyers keep their withdrawal right.
 */
const sellingReviewed = false;

/** Publishes the privacy page. Needed as soon as visitors can create accounts. */
export const privacyReady = !!(operator.name && operator.email && operator.country);

/** Publishes terms and refunds, and is required (with STRIPE_ALLOW_LIVE) for a live Stripe key. */
export const legalReady = sellingReviewed && privacyReady && !!(operator.address && operator.registration);

export const policiesUpdated = "13 December 2026";

/** A value for policy text: the real one, or a visible [fill-in field]. */
export const field = (value: string, label: string) => value || `[${label}]`;
