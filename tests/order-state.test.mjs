import test from "node:test";
import assert from "node:assert/strict";
import { orderState, stripeKeyAllowed } from "../src/lib/order-state.ts";

const base = {
  sessionStatus: "complete", paymentStatus: "paid", asyncFailed: false,
  amountCharged: 999, amountRefunded: 0, disputeStatuses: [],
};
const state = (extra) => orderState({ ...base, ...extra });

test("only settled payments grant access", () => {
  assert.deepEqual(state({}), { status: "paid", grant: true });
  assert.deepEqual(state({ paymentStatus: "no_payment_required", amountCharged: 0 }), { status: "paid", grant: true });
  assert.deepEqual(state({ paymentStatus: "unpaid" }), { status: "pending", grant: false });
  assert.deepEqual(state({ paymentStatus: "unpaid", asyncFailed: true }), { status: "failed", grant: false });
});

test("refund policy", () => {
  assert.deepEqual(state({ amountRefunded: 999 }), { status: "refunded", grant: false });
  assert.deepEqual(state({ amountRefunded: 100 }), { status: "partially_refunded", grant: true });
});

test("dispute policy", () => {
  for (const d of ["needs_response", "under_review", "lost"]) {
    assert.deepEqual(state({ disputeStatuses: [d] }), { status: "disputed", grant: false });
  }
  assert.deepEqual(state({ disputeStatuses: ["won"] }), { status: "paid", grant: true });
  assert.deepEqual(state({ disputeStatuses: ["warning_needs_response"] }), { status: "paid", grant: true });
});

test("live keys need an explicit switch", () => {
  assert.equal(stripeKeyAllowed("sk_test_x", false), true);
  assert.equal(stripeKeyAllowed("sk_live_x", false), false);
  assert.equal(stripeKeyAllowed("sk_live_x", true), true);
  assert.equal(stripeKeyAllowed("pk_test_x", false), false);
  assert.equal(stripeKeyAllowed(undefined, true), false);
});
