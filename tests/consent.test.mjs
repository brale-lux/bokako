import { test } from "node:test";
import assert from "node:assert/strict";
import { CONSENT_VERSION, consentText } from "../src/lib/consent.ts";

test("only known consent versions resolve to a text", () => {
  assert.match(consentText(CONSENT_VERSION), /lose my 14-day right/);
  for (const v of [undefined, null, "", "1999-01-01", "toString"]) assert.equal(consentText(v), null);
});
