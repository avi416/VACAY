// The published token copy (docs/design-tokens.json) equals the internal source of truth whenever both exist.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { INTERNAL_TOKENS, PUBLIC_TOKENS } from "./design-tokens.mjs";

test("docs/design-tokens.json is the published copy of the design tokens", () => {
  assert.ok(existsSync(PUBLIC_TOKENS), "the published copy exists");
  const published = JSON.parse(readFileSync(PUBLIC_TOKENS, "utf8"));
  if (existsSync(INTERNAL_TOKENS)) assert.deepEqual(published, JSON.parse(readFileSync(INTERNAL_TOKENS, "utf8")), "copy the internal tokens to docs/");
});
