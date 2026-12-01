// PR-2 U-P (P-D2): the hash -> dialog id parser accepts only ids from the known list (an allowlist).
import assert from "node:assert/strict";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const { dialogFromHash } = createLoader()("src/lib/dialog-hash.ts");
const known = ["vacation-ski", "vacation-israel-eilat", "cruise-kids"];

test("a known id, with or without '#', or percent-encoded, is returned", () => {
  assert.equal(dialogFromHash("#vacation-ski", known), "vacation-ski");
  assert.equal(dialogFromHash("cruise-kids", known), "cruise-kids");
  assert.equal(dialogFromHash("#vacation%2Disrael-eilat", known), "vacation-israel-eilat");
});

test("anything not in the list is null and never throws", () => {
  const unknown = ["", "#", "#vacation-", "#vacation-ski ", "#VACATION-SKI", "#cruise-kids#x", "#%E0%A4%A", "#\"]),img[src=x]", "#content", "#__proto__", "#constructor"];
  for (const hash of unknown) assert.equal(dialogFromHash(hash, known), null, hash);
  assert.equal(dialogFromHash("#vacation-ski", []), null);
});
