import test from "node:test";
import assert from "node:assert/strict";
import { accessibleFiles, isEntitlementValid, safeNext } from "../src/lib/access.ts";

const now = new Date("2026-06-01T00:00:00Z");
const ent = { status: "active", revoked_at: null, valid_from: "2026-01-01T00:00:00Z", valid_until: null };
const file = (id, published_at, extra = {}) => ({
  id, published_at, withdrawn: false, buyers_get_updates: true, is_active: false, ...extra,
});
const ids = (files, at) => accessibleFiles(files, at).map((f) => f.id).sort();

test("entitlement validity", () => {
  assert.equal(isEntitlementValid(ent, now), true);
  assert.equal(isEntitlementValid({ ...ent, status: "revoked" }, now), false);
  assert.equal(isEntitlementValid({ ...ent, revoked_at: "2026-02-01T00:00:00Z" }, now), false);
  assert.equal(isEntitlementValid({ ...ent, valid_until: "2026-05-01T00:00:00Z" }, now), false);
  assert.equal(isEntitlementValid({ ...ent, valid_from: "2026-07-01T00:00:00Z" }, now), false);
});

test("buyer keeps the purchased version and gets only allowed updates", () => {
  const files = [
    file("v0", "2025-11-01T00:00:00Z"),
    file("v1", "2025-12-01T00:00:00Z"),
    file("v2", "2026-02-01T00:00:00Z"),
    file("v3", "2026-03-01T00:00:00Z", { buyers_get_updates: false, is_active: true }),
  ];
  assert.deepEqual(ids(files, "2026-01-01T00:00:00Z"), ["v1", "v2"]);
});

test("unpublished and withdrawn files are never downloadable", () => {
  const files = [file("draft", null), file("bad", "2025-12-01T00:00:00Z", { withdrawn: true })];
  assert.deepEqual(ids(files, "2026-01-01T00:00:00Z"), []);
});

test("sold before any file existed: current version is delivered", () => {
  const files = [file("v1", "2026-02-01T00:00:00Z", { buyers_get_updates: false, is_active: true })];
  assert.deepEqual(ids(files, "2026-01-01T00:00:00Z"), ["v1"]);
});

test("redirect targets stay on this site", () => {
  assert.equal(safeNext("/account/downloads"), "/account/downloads");
  for (const bad of ["//evil.example", "https://evil.example", "/\\evil.example", "", null]) {
    assert.equal(safeNext(bad), "/account");
  }
});
