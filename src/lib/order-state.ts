/** Pure rules (no imports) turning Stripe's CURRENT state into order status and access. */

export type PaymentSnapshot = {
  sessionStatus: string | null; // open | complete | expired
  paymentStatus: string; // paid | unpaid | no_payment_required
  asyncFailed: boolean;
  amountCharged: number;
  amountRefunded: number;
  disputeStatuses: string[];
};

export type OrderStatus = "pending" | "paid" | "refunded" | "partially_refunded" | "disputed" | "failed";

/**
 * Policy: full refund revokes access; partial refund keeps it. A chargeback (open or lost)
 * revokes it; a won dispute restores it. Early-warning inquiries ("warning_*") keep access.
 */
export function orderState(s: PaymentSnapshot): { status: OrderStatus; grant: boolean } {
  const settled = s.paymentStatus === "paid" || s.paymentStatus === "no_payment_required";
  if (!settled) return { status: s.asyncFailed ? "failed" : "pending", grant: false };
  if (s.disputeStatuses.some((d) => d === "needs_response" || d === "under_review" || d === "lost")) {
    return { status: "disputed", grant: false };
  }
  if (s.amountRefunded > 0) {
    return s.amountRefunded >= s.amountCharged
      ? { status: "refunded", grant: false }
      : { status: "partially_refunded", grant: true };
  }
  return { status: "paid", grant: true };
}

/** Test keys only, unless live selling has been switched on deliberately. */
export function stripeKeyAllowed(key: string | undefined, allowLive: boolean) {
  if (!key) return false;
  if (/^(sk|rk)_test_/.test(key)) return true;
  return allowLive && /^(sk|rk)_live_/.test(key);
}
