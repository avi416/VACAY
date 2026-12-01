// E4-13b: the public site reads the managed contact settings. Tested at the data layer the layout and pages use
// (getPublished over the local provider + the href builders), as tests/public-content.test.mjs does.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const load = createLoader();
const { defaults } = load("src/lib/content/defaults.ts");
const { buildWhatsappUrl, buildWhatsappMessage } = load("src/lib/whatsapp.ts");
const { whatsappRequestHref } = load("src/components/sections/TripCard.tsx");
const { phoneLinks, site } = load("src/content/site.ts");
const { organizationJsonLd } = load("src/lib/structured-data.ts");
const doc = (data) => ({ schemaVersion: 1, key: "settings", version: 1, published: { data, updatedAt: "2026-11-30T10:00:00.000Z" }, draft: null });

async function publishedSettings(data) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "public-settings-")), ".content-dev", "content.json");
  mkdirSync(path.dirname(file));
  writeFileSync(file, JSON.stringify({ settings: doc(data) }));
  process.env.CONTENT_PROVIDER = "local";
  try {
    const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
    const index = createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => createLocalProvider(file) } })("src/lib/content/index.ts");
    return await index.getPublished("settings");
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
}

const changed = {
  ...defaults.settings,
  whatsapp: "972521234567",
  phoneDisplay: "052-123-4567",
  whatsappGreeting: "היי VACAY",
  footerText: "טקסט תחתית",
  social: { instagram: "https://instagram.com/vacay" },
};

test("changed settings change the WhatsApp, phone and JSON-LD the site builds", async () => {
  const settings = await publishedSettings(changed);
  assert.equal(settings.whatsapp, "972521234567");

  const request = new URL(whatsappRequestHref("נושא", "קרוז", settings));
  assert.equal(request.host, "wa.me");
  assert.equal(request.pathname, "/972521234567");
  assert.equal(request.searchParams.get("text"), "היי VACAY\nנושא: קרוז");

  const empty = { name: "דנה", phone: "0501234567", email: "", type: "", topic: "", passengers: "", party: "", when: "", flex: "", notes: "", port: "", cabin: "" };
  const form = new URL(buildWhatsappUrl(buildWhatsappMessage(empty, settings.whatsappGreeting), settings.whatsapp));
  assert.equal(form.pathname, "/972521234567");
  assert.ok(form.searchParams.get("text").startsWith("היי VACAY\n"));

  assert.deepEqual(phoneLinks(settings.whatsapp, settings.phoneDisplay), { display: "052-123-4567", href: "tel:+972521234567", e164: "+972521234567" });
  const node = organizationJsonLd(settings);
  assert.equal(node.telephone, "+972521234567");
  assert.deepEqual(node.sameAs, ["https://instagram.com/vacay"]);
});

test("an invalid number is rejected by the schema and the site falls back to the defaults", async () => {
  const settings = await publishedSettings({ ...changed, whatsapp: "12345" }); // not 05X or 972 + 8-9 digits (E4-D7)
  assert.equal(settings.whatsapp, defaults.settings.whatsapp);
  assert.equal(new URL(whatsappRequestHref("נושא", "x", settings)).pathname, `/${defaults.settings.whatsapp}`);
  assert.equal(phoneLinks(settings.whatsapp, settings.phoneDisplay).href, site.phone.href);
});

test("the defaults keep today's links (no visible change)", () => {
  assert.equal(whatsappRequestHref("יעד", "יוון"), whatsappRequestHref("יעד", "יוון", defaults.settings));
  assert.equal(site.phone.href, "tel:+972506684262");
  assert.equal(organizationJsonLd().telephone, "+972506684262");
  assert.equal(organizationJsonLd().sameAs, undefined);
});
