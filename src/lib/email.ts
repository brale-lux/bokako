import "server-only";

/**
 * Order confirmation through Resend's HTTP API. Skipped unless RESEND_API_KEY and EMAIL_FROM are
 * set. Links to the signed-in library only; never attaches or links a file directly.
 */
export async function sendOrderConfirmation(to: string, productTitle: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bokako.com";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to,
      subject: `Your Bokako order: ${productTitle}`,
      text: `Thank you for your order of ${productTitle}.\n\nSign in to download it:\n${site}/account/downloads\n`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error("Order email failed with status", res.status); // no personal data in logs
}
