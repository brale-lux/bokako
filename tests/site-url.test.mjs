import { test } from "node:test";
import assert from "node:assert/strict";
import { siteUrl } from "../src/lib/site-url.ts";

test("site address per environment", () => {
  const preview = { VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "x-git-feature.vercel.app" };
  assert.equal(siteUrl({}), "https://bokako.com");
  assert.equal(siteUrl(preview), "https://x-git-feature.vercel.app");
  assert.equal(siteUrl({ ...preview, VERCEL_ENV: "production" }), "https://bokako.com");
  assert.equal(siteUrl({ ...preview, NEXT_PUBLIC_SITE_URL: "http://localhost:3100/" }), "http://localhost:3100");
});
