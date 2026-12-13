import "server-only";
import { siteUrl } from "@/lib/site-url";

/**
 * Order confirmation through Resend's HTTP API. Skipped unless RESEND_API_KEY and EMAIL_FROM are
 * set. Links to the signed-in library only; never attaches or links a file directly.
 */
export async function sendOrderConfirmation(to: string, productTitle: string, consent: { text: string; at: string } | null = null) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return;
  const site = siteUrl();
  // Required confirmation of the consent that ended the withdrawal right.
  const agreed = consent ? `\nWhen ordering on ${consent.at.slice(0, 10)} you agreed: "${consent.text}"\n` : "";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to,
      subject: `Your Bokako order: ${productTitle}`,
      text: `Thank you for your order of ${productTitle}.\n\nSign in to download it:\n${site}/account/downloads\n${agreed}`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error("Order email failed with status", res.status); // no personal data in logs
}
