/**
 * The buyer's agreement to immediate delivery, which ends the 14-day EU/UK withdrawal right for
 * digital content. Orders refer to a version, so never edit a published text: add a new version.
 */
export const CONSENT_VERSION = "2026-12-13";

const TEXTS: Record<string, string> = {
  "2026-12-13":
    "I want to download this product immediately. I agree that delivery starts now and I acknowledge that I therefore lose my 14-day right to withdraw from the purchase.",
};

export const consentText = (version: string | null | undefined) =>
  version && Object.hasOwn(TEXTS, version) ? TEXTS[version] : null;
