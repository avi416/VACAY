// E4-01 + E4-01b: the typed content model and its validator (architecture-E4 §3). The current e3 content, mapped to the
// model, passes; invalid documents are rejected with a path and a message. Base: feat/e2-1-content-json tests.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDoc, normalizeWhatsapp, SCHEMA_VERSION } from "../src/lib/content/schema.ts";
import createLoader from "./load-source.cjs";

const load = createLoader();
/** The E4-01/E4-01b mapping of the e3 exports to ContentMap, moved to `defaults.ts` by E4-02. */
const { defaults: mapped } = load("src/lib/content/defaults.ts");

const UPDATED = "2026-11-30T10:00:00.000Z";
// 2026-12-01 E6 U-B: the stored version is per key (the windows are 2); validateDoc returns the current one.
const docOf = (key, data) => ({ schemaVersion: SCHEMA_VERSION[key] ?? 1, key, version: 1, published: { data: structuredClone(data), updatedAt: UPDATED }, draft: null });
const rejects = (result, pathPrefix, message) => {
  assert.equal(result.ok, false, "expected the validator to reject");
  assert.ok(result.issues.some((i) => i.path.startsWith(pathPrefix) && (!message || message.test(i.message))), JSON.stringify(result.issues));
};

test("the mapping covers every current item", () => {
  assert.equal(mapped.settings.whatsapp, "972506684262");
  assert.equal(mapped.vacationCategories.length, 6);
  assert.equal(mapped.cruiseCategories.length, 8); // updated 2026-12 (client request): + organized, kosher
  assert.equal(mapped.places.length, 18);
  assert.equal(mapped.israelVacations.length, 6);
  assert.equal(mapped.home.hero.images.length, 6);
  assert.equal(mapped.home.faq.length, 6);
  assert.equal(mapped.cruiseExtras.routes.length, 4); // updated 2026-12-02 (client update): without Hawaii
  assert.equal(mapped.cruiseExtras.tips.length, 6);
  assert.equal(mapped.cruiseExtras.companies.length, 8);
  assert.equal(mapped.cruiseExtras.alreadyAbroad.cities.length, 8); // updated 2026-12-02 (client update): +3 cities
  assert.equal(mapped.cruiseExtras.futureCruises.length, 2);
  assert.ok(!JSON.stringify(mapped).includes("data:"), "no data: URL in managed content");
  for (const list of [mapped.vacationCategories, mapped.israelVacations, mapped.cruiseCategories, mapped.places]) {
    for (const item of list) assert.ok(item.dialog, `${item.id} has no dialog`);
  }
});

for (const key of Object.keys(mapped)) {
  test(`the current ${key} content passes as published and as draft, and comes back as a new equal object`, () => {
    const doc = docOf(key, mapped[key]);
    const result = validateDoc(key, doc);
    assert.equal(result.ok, true, JSON.stringify(result.issues));
    assert.deepEqual(result.doc, doc);
    assert.notEqual(result.doc.published.data, doc.published.data);
    const draft = { ...doc, draft: doc.published, published: null };
    assert.equal(validateDoc(key, draft).ok, true);
  });
}

test("a missing field is rejected with its path", () => {
  const data = structuredClone(mapped.vacationCategories);
  delete data[0].title;
  rejects(validateDoc("vacationCategories", docOf("vacationCategories", data)), "published.data[0].title", /חובה/);
  const ship = structuredClone(mapped.cruiseCategories);
  delete ship[0].dialog.ships[0].image;
  rejects(validateDoc("cruiseCategories", docOf("cruiseCategories", ship)), "published.data[0].dialog.ships[0].image", /חובה/);
  const doc = docOf("settings", mapped.settings);
  delete doc.version;
  rejects(validateDoc("settings", doc), "version", /חובה/);
});

test("a URL must be https without credentials (javascript: and data: rejected)", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "http://example.com", "//evil.com", "https://u:p@example.com", "java\tscript:alert(1)"]) {
    const data = structuredClone(mapped.cruiseCategories);
    data[0].dialog.ships[0].officialUrl = bad;
    rejects(validateDoc("cruiseCategories", docOf("cruiseCategories", data)), "published.data[0].dialog.ships[0].officialUrl");
  }
});

test("image src: local /images/ only; /uploads-dev/ only for local; the bucket prefix only for its bucket; data: never", () => {
  const withSrc = (src) => {
    const data = structuredClone(mapped.places);
    data[0].dialog.image.src = src;
    return docOf("places", data);
  };
  for (const bad of ["data:image/svg+xml,x", "/images/../x.webp", "/images//x.webp", "/images/x.svg", "https://evil.com/x.webp", "/uploads-dev/abcdef123456.webp"]) {
    rejects(validateDoc("places", withSrc(bad)), "published.data[0].dialog.image.src", /תמונה/);
  }
  assert.equal(validateDoc("places", withSrc("/uploads-dev/abcdef123456.webp"), { provider: "local" }).ok, true);
  rejects(validateDoc("places", withSrc("/uploads-dev/abcdef123456.webp"), { provider: "firebase" }), "published.data[0].dialog.image.src");
  const storage = "https://firebasestorage.googleapis.com/v0/b/vacay-test.appspot.com/o/uploads%2Fabc.webp?alt=media";
  assert.equal(validateDoc("places", withSrc(storage), { storageBucket: "vacay-test.appspot.com" }).ok, true);
  rejects(validateDoc("places", withSrc(storage), { storageBucket: "other-bucket" }), "published.data[0].dialog.image.src");
  rejects(validateDoc("places", withSrc(storage)), "published.data[0].dialog.image.src");
});

test("a duplicate id is rejected, per collection and per dialog", () => {
  const data = structuredClone(mapped.places);
  data[1].id = data[0].id;
  data[1].dialog.id = data[0].dialog.id;
  rejects(validateDoc("places", docOf("places", data)), "published.data[1].id", /כבר קיים/);
  const cards = structuredClone(mapped.vacationCategories);
  // 2026-12-01 E6 U-B: the cards are groups -> entries.
  cards[0].dialog.groups[0].entries[1].id = cards[0].dialog.groups[0].entries[0].id;
  rejects(validateDoc("vacationCategories", docOf("vacationCategories", cards)), "published.data[0].dialog.groups[0].entries[1].id", /כבר קיים/);
  const pattern = structuredClone(mapped.cruiseCategories);
  pattern[0].id = "Bad Id";
  rejects(validateDoc("cruiseCategories", docOf("cruiseCategories", pattern)), "published.data[0].id", /מזהה/);
});

test("text longer than allowed is rejected (title 120, text 1200)", () => {
  const data = structuredClone(mapped.vacationCategories);
  data[0].title = "א".repeat(121);
  data[0].dialog.intro = "א".repeat(1201);
  const result = validateDoc("vacationCategories", docOf("vacationCategories", data));
  rejects(result, "published.data[0].title", /עד 120/);
  rejects(result, "published.data[0].dialog.intro", /עד 1200/);
  data[0].title = "א".repeat(120);
  data[0].dialog.intro = "א".repeat(1200);
  assert.equal(validateDoc("vacationCategories", docOf("vacationCategories", data)).ok, true);
});

test("unknown keys, __proto__ and constructor are rejected; href is not allowed next to a dialog", () => {
  const extra = docOf("settings", mapped.settings);
  extra.updatedBy = "someone@example.com";
  rejects(validateDoc("settings", extra), "updatedBy", /לא מוכר/);
  rejects(validateDoc("settings", JSON.parse(`{"schemaVersion":1,"key":"settings","version":0,"published":null,"draft":null,"__proto__":{"x":1}}`)), "__proto__");
  const ctor = structuredClone(mapped.places);
  ctor[0].constructor = "x";
  rejects(validateDoc("places", docOf("places", ctor)), "published.data[0].constructor");
  const href = structuredClone(mapped.vacationCategories);
  href[0].href = "/contact";
  rejects(validateDoc("vacationCategories", docOf("vacationCategories", href)), "published.data[0].href", /לא מוכר/);
});

test("C0 and bidi controls are stripped, not stored", () => {
  const data = structuredClone(mapped.places);
  data[0].label = "ספ‮רד\u0000";
  const result = validateDoc("places", docOf("places", data));
  assert.equal(result.ok, true);
  assert.equal(result.doc.published.data[0].label, "ספרד");
});

test("grids need a visible item and dialogs a card; places may be empty on purpose", () => {
  const hidden = structuredClone(mapped.cruiseCategories).map((item) => ({ ...item, visible: false }));
  rejects(validateDoc("cruiseCategories", docOf("cruiseCategories", hidden)), "published.data", /גלוי/);
  rejects(validateDoc("vacationCategories", docOf("vacationCategories", [])), "published.data");
  const noCards = structuredClone(mapped.vacationCategories);
  // 2026-12-01 E6 U-B: no groups at all, or groups with no entry, are rejected.
  noCards[0].dialog.groups = [];
  rejects(validateDoc("vacationCategories", docOf("vacationCategories", noCards)), "published.data[0].dialog.groups", /קבוצה/);
  noCards[0].dialog.groups = [{ id: "all", title: "", entries: [], order: 0, visible: true }];
  rejects(validateDoc("vacationCategories", docOf("vacationCategories", noCards)), "published.data[0].dialog.groups", /גלוי/);
  assert.equal(validateDoc("places", docOf("places", [])).ok, true);
  const allHidden = structuredClone(mapped.places).map((item) => ({ ...item, visible: false }));
  assert.equal(validateDoc("places", docOf("places", allHidden)).ok, true);
});

test("a tile opens its own dialog, and the place kind decides the dialog prefix", () => {
  const data = structuredClone(mapped.vacationCategories);
  data[0].dialog.id = "vacation-beach";
  rejects(validateDoc("vacationCategories", docOf("vacationCategories", data)), "published.data[0].dialog.id", /vacation-city/);
  const kind = structuredClone(mapped.places);
  kind[0].kind = "region";
  rejects(validateDoc("places", docOf("places", kind)), "published.data[0].dialog.id", /region-/);
  kind[0].kind = "city";
  rejects(validateDoc("places", docOf("places", kind)), "published.data[0].kind");
});

test("document envelope: key, schemaVersion, version, updatedAt, size and arrays", () => {
  rejects(validateDoc("places", docOf("settings", mapped.settings)), "key");
  rejects(validateDoc("settings", { ...docOf("settings", mapped.settings), schemaVersion: 2 }), "schemaVersion");
  rejects(validateDoc("settings", { ...docOf("settings", mapped.settings), version: -1 }), "version");
  rejects(validateDoc("settings", { ...docOf("settings", mapped.settings), published: { data: mapped.settings, updatedAt: "yesterday" } }), "published.updatedAt");
  rejects(validateDoc("nope", docOf("settings", mapped.settings)), "key", /לא מוכר/);
  rejects(validateDoc("settings", null), "(שורש)");
  const big = structuredClone(mapped.places);
  big[0].dialog.text = "א".repeat(300 * 1024);
  rejects(validateDoc("places", docOf("places", big)), "(שורש)", /256KB/);
  const many = Array.from({ length: 201 }, (_, i) => ({ ...structuredClone(mapped.places[0]), id: `p-${i}`, kind: "region", dialog: { ...mapped.places[0].dialog, id: `region-p-${i}` } }));
  rejects(validateDoc("places", docOf("places", many)), "published.data", /עד 200/);
});

test("WhatsApp is normalized and checked", () => {
  assert.equal(normalizeWhatsapp("050-668-4262"), "972506684262");
  const ok = validateDoc("settings", docOf("settings", { ...mapped.settings, whatsapp: "050-668-4262" }));
  assert.equal(ok.ok, true);
  assert.equal(ok.doc.published.data.whatsapp, "972506684262");
  rejects(validateDoc("settings", docOf("settings", { ...mapped.settings, whatsapp: "12345" })), "published.data.whatsapp", /וואטסאפ/);
});

// E4-01b

const dana = { id: "dana", name: "דנה", destination: "יוון", text: "תכנון מדויק וליווי לאורך כל הדרך.", order: 0, visible: true };

test("every list item needs an id, an integer order and a boolean visible", () => {
  for (const [field, value] of [["order", undefined], ["order", -1], ["order", 1.5], ["visible", undefined], ["visible", "yes"]]) {
    const data = [{ ...dana }];
    if (value === undefined) delete data[0][field]; else data[0][field] = value;
    rejects(validateDoc("testimonials", docOf("testimonials", data)), `published.data[0].${field}`);
  }
  const home = structuredClone(mapped.home);
  delete home.faq[0].id;
  rejects(validateDoc("home", docOf("home", home)), "published.data.faq[0].id", /חובה/);
});

test("testimonials: empty by default, a real one passes", () => {
  assert.equal(mapped.testimonials.length, 0);
  assert.equal(validateDoc("testimonials", docOf("testimonials", [dana])).ok, true);
});

test("home hero: 1..8 images, one visible, no data: or base64", () => {
  const home = structuredClone(mapped.home);
  home.hero.images = Array.from({ length: 9 }, (_, i) => ({ ...mapped.home.hero.images[0], id: `s-${i}` }));
  rejects(validateDoc("home", docOf("home", home)), "published.data.hero.images", /עד 8/);
  home.hero.images = mapped.home.hero.images.map((image) => ({ ...image, visible: false }));
  rejects(validateDoc("home", docOf("home", home)), "published.data.hero.images", /גלוי/);
  home.hero.images = structuredClone(mapped.home.hero.images);
  home.hero.images[0].src = "data:image/webp;base64,UklGRg==";
  rejects(validateDoc("home", docOf("home", home)), "published.data.hero.images[0].src", /תמונה/);
});

test("E4-R1c home hero title: zero or one line break, lines trimmed, other controls stripped, same cap", () => {
  const withTitle = (value) => {
    const home = structuredClone(mapped.home);
    home.hero.title = value;
    return validateDoc("home", docOf("home", home));
  };
  assert.equal(mapped.home.hero.title, "מתכננים יחד את\nהחופשה הבאה", "the default keeps the owner's break");
  assert.equal(withTitle(mapped.home.hero.title).doc.published.data.hero.title, "מתכננים יחד את\nהחופשה הבאה");
  assert.equal(withTitle("כותרת אחת").doc.published.data.hero.title, "כותרת אחת");
  assert.equal(withTitle("  שורה א \r\n שורה\u0007 ב  ").doc.published.data.hero.title, "שורה א\nשורה ב");
  rejects(withTitle("א\nב\nג"), "published.data.hero.title", /שבירת שורה אחת/);
  rejects(withTitle("שורה\n"), "published.data.hero.title", /חובה/);
  rejects(withTitle(`${"א".repeat(60)}\n${"ב".repeat(60)}`), "published.data.hero.title", /עד 120/);
  const home = structuredClone(mapped.home);
  home.about.title = "א\nב";
  assert.equal(validateDoc("home", docOf("home", home)).doc.published.data.about.title, "אב", "other titles still drop the break");
});

test("Israel: a card may have no image, but the data: placeholder is rejected; the dialog id is vacation-israel-<id>", () => {
  const data = structuredClone(mapped.israelVacations);
  // 2026-12-01 E6 U-B: groups -> entries.
  data[0].dialog.groups[0].entries[0].image = { src: "data:image/svg+xml,%3Csvg%3E", alt: "", width: 960, height: 640 };
  rejects(validateDoc("israelVacations", docOf("israelVacations", data)), "published.data[0].dialog.groups[0].entries[0].image.src", /תמונה/);
  const wrong = structuredClone(mapped.israelVacations);
  wrong[0].dialog.id = "vacation-eilat";
  rejects(validateDoc("israelVacations", docOf("israelVacations", wrong)), "published.data[0].dialog.id", /vacation-israel-eilat/);
});

test("cruise extras: links are https or an internal path; logos are images or the repo cruise-line SVGs", () => {
  const withHref = (value) => {
    const data = structuredClone(mapped.cruiseExtras);
    data.futureCruises[0].link.href = value;
    return validateDoc("cruiseExtras", docOf("cruiseExtras", data));
  };
  assert.equal(withHref("/contact?type=%D7%A7%D7%A8%D7%95%D7%96").ok, true);
  for (const bad of ["javascript:alert(1)", "//evil.com", "/\\evil.com", "http://example.com", "data:text/html,x", "/a b"]) {
    rejects(withHref(bad), "published.data.futureCruises[0].link.href");
  }
  const company = structuredClone(mapped.cruiseExtras);
  company.companies[0].url = "javascript:alert(1)";
  company.companies[1].logo.src = "/images/x.svg";
  const result = validateDoc("cruiseExtras", docOf("cruiseExtras", company));
  rejects(result, "published.data.companies[0].url", /https/);
  rejects(result, "published.data.companies[1].logo.src", /תמונה/);
  const noLogo = structuredClone(mapped.cruiseExtras);
  delete noLogo.companies[0].logo;
  assert.equal(validateDoc("cruiseExtras", docOf("cruiseExtras", noLogo)).ok, true);
});

test("settings: phone, social links https only, SEO length limits", () => {
  const withSettings = (patch) => validateDoc("settings", docOf("settings", { ...structuredClone(mapped.settings), ...patch }));
  assert.equal(withSettings({ social: { instagram: "https://www.instagram.com/vacay" } }).ok, true);
  rejects(withSettings({ social: { instagram: "http://instagram.com/vacay" } }), "published.data.social.instagram", /https/);
  rejects(withSettings({ social: { facebook: "javascript:alert(1)" } }), "published.data.social.facebook");
  rejects(withSettings({ social: { x: "https://x.com/vacay" } }), "published.data.social.x", /לא מוכר/);
  rejects(withSettings({ phoneDisplay: "call me" }), "published.data.phoneDisplay", /טלפון/);
  rejects(withSettings({ whatsapp: "05O-668-4262" }), "published.data.whatsapp", /וואטסאפ/);
  const seo = structuredClone(mapped.settings.seo);
  seo.home.title = "א".repeat(71);
  seo.cruises.description = "א".repeat(171);
  const result = withSettings({ seo });
  rejects(result, "published.data.seo.home.title", /עד 70/);
  rejects(result, "published.data.seo.cruises.description", /עד 170/);
  const missing = structuredClone(mapped.settings.seo);
  delete missing.contact;
  rejects(withSettings({ seo: missing }), "published.data.seo.contact", /חובה/);
});

// E4-02: defaults.ts, E4-D6, E4-D7

// updated 2026-11-30: E4-04 made defaults.ts the one copy of the SEO text; the pages read it, so assert no page copy is left.
test("defaults: the pages take their SEO from settings (one copy, E4-04)", () => {
  const pages = { home: "src/app/page.tsx", vacations: "src/app/vacations/page.tsx", cruises: "src/app/cruises/page.tsx", contact: "src/app/contact/page.tsx" };
  for (const [page, file] of Object.entries(pages)) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /description: "/, page);
    assert.match(source, new RegExp(`getPublished\\("settings"\\)[\\s\\S]*seo\\.${page}`), page);
    assert.ok(mapped.settings.seo[page].description.length > 0, page);
  }
});

test("E4-D6: every managed list item in every collection has an id, an order and visible", () => {
  const lists = [
    mapped.home.hero.images, mapped.home.faq, mapped.vacationCategories, mapped.israelVacations, mapped.cruiseCategories,
    mapped.cruiseExtras.routes, mapped.cruiseExtras.tips, mapped.cruiseExtras.companies, mapped.cruiseExtras.alreadyAbroad.cities,
    mapped.cruiseExtras.futureCruises, mapped.places,
  ];
  for (const list of lists) {
    list.forEach((item, index) => {
      assert.equal(typeof item.id, "string");
      assert.equal(item.order, index);
      assert.equal(item.visible, true);
    });
  }
});

test("E4-D7: LRM/RLM are kept; embedding, override and isolate controls are stripped; WhatsApp stays digits only", () => {
  const data = structuredClone(mapped.places);
  data[0].label = "ספרד ‏Barcelona‎ ‪x‬⁦y⁩‫z‭";
  const result = validateDoc("places", docOf("places", data));
  assert.equal(result.ok, true, JSON.stringify(result.issues));
  assert.equal(result.doc.published.data[0].label, "ספרד ‏Barcelona‎ xyz");
  assert.ok(mapped.home.faq.some((item) => /[‎‏]/.test(item.answer)), "the FAQ keeps its RLM marks");
  assert.equal(validateDoc("home", docOf("home", mapped.home)).ok, true);
  for (const bad of ["‏0506684262", "0506684262‎", "972-50-668-4262x"]) {
    rejects(validateDoc("settings", docOf("settings", { ...mapped.settings, whatsapp: bad })), "published.data.whatsapp", /וואטסאפ/);
  }
});
