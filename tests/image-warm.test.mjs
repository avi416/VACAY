// After a publish the optimizer is asked for the sizes of the key's images (src/lib/images/warm.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const stubs = { "server-only": {}, "@/lib/content": { getRepository: () => ({}) }, "@/lib/content/repository": { readDoc: async () => null } };
const { imageSources, optimizerUrl, warmPublishedImages } = createLoader(stubs)("src/lib/images/warm.ts");

test("imageSources: every uploaded photo and site file once, nothing else", () => {
  const upload = "https://storage.example/v0/b/bucket/o/content-images%2Fabc.webp?alt=media";
  const data = {
    hero: { image: { src: upload, alt: "", width: 10, height: 10 } },
    cards: [{ image: { src: "/images/cards/a.webp" } }, { image: { src: "/images/cards/a.webp" } }, { image: { src: "/images/logo/x.png" } }],
    skipped: [{ src: "data:image/png;base64,AAAA" }, { src: "/images/icon.svg" }, { src: "//elsewhere.example/a.webp" }, { src: 5 }, null],
  };
  assert.deepEqual(imageSources(data).sort(), ["/images/cards/a.webp", "/images/logo/x.png", upload].sort());
  assert.deepEqual(imageSources(null), []);
});

test("imageSources is bounded: at most 160 images", () => {
  const many = Array.from({ length: 400 }, (_, i) => ({ src: `/images/cards/p-${i}.webp` }));
  assert.equal(imageSources(many).length, 160);
});

test("optimizerUrl is the address next/image asks for (quality 85, the src encoded)", () => {
  assert.equal(optimizerUrl("https://example.com", "/images/a b.webp", 384), "https://example.com/_next/image?url=%2Fimages%2Fa%20b.webp&w=384&q=85");
});

test("warmPublishedImages does nothing off the deployed site and never throws", async () => {
  const saved = process.env.VERCEL;
  delete process.env.VERCEL;
  try { await assert.doesNotReject(() => warmPublishedImages("home")); } finally { if (saved !== undefined) process.env.VERCEL = saved; }
});
