// E6 U-E2 (architecture-E6 §2.2, §4): /contact reads the managed `contactPage` content through the data layer the page
// uses (the local provider + getPublished): the hero, the form's title/intro/submit, the aside card and the quick chips.
// P-D6: nothing here stores visitor data; the chips and the aside only build WhatsApp links.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const nextImage = { __esModule: true, default: ({ src, alt }) => createElement("img", { src, alt }) };
const nextLink = { __esModule: true, default: ({ href, children, ...rest }) => createElement("a", { href, ...rest }, children) };
const nextNavigation = { useSearchParams: () => new URLSearchParams() };
const { defaults } = createLoader()("src/lib/content/defaults.ts");
const { contactAside, contactHero, inquiry, quickContact } = createLoader()("src/content/contact.ts");

const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
const dom = (element) => new JSDOM(renderToStaticMarkup(element)).window.document;

/** The content layer, with `contactPage` published as `data` through the local provider (undefined = never published). */
function contentLayer(data) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "contact-managed-")), ".content-dev", "content.json");
  mkdirSync(path.dirname(file));
  const docs = data ? { contactPage: { schemaVersion: 1, key: "contactPage", version: 1, published: { data, updatedAt: "2026-12-01T10:00:00.000Z" }, draft: null } } : {};
  writeFileSync(file, JSON.stringify(docs));
  const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
  return createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => createLocalProvider(file) } })("src/lib/content/index.ts");
}

/** Renders the page's three parts from one published `contactPage`: the page (hero stubbed: its props are captured),
 *  the real hero (aside stubbed), the aside and the client form with the props the page passed. */
async function renderContact(data) {
  process.env.CONTENT_PROVIDER = "local";
  try {
    const content = contentLayer(data);
    let heroProps;
    const page = createLoader({
      "@/lib/content": content,
      "next/link": nextLink,
      "@/components/sections/ContactHero": { ContactHero: (props) => { heroProps = props; return null; } },
    })("src/app/contact/page.tsx");
    const pageDoc = dom(await page.default());
    const { ContactHero } = createLoader({ "next/image": nextImage, "@/components/contact/ContactAside": { ContactAside: () => null } })("src/components/sections/ContactHero.tsx");
    const heroDoc = dom(createElement(ContactHero, { hero: heroProps.hero, form: null }));
    const { ContactAside } = createLoader({ "@/lib/content": content })("src/components/contact/ContactAside.tsx");
    const asideDoc = dom(await ContactAside({ titleClassName: "title", actionClassName: "action" }));
    const { ContactForm } = createLoader({ "next/link": nextLink, "next/navigation": nextNavigation })("src/components/contact/ContactForm.tsx");
    const formDoc = dom(createElement(ContactForm, heroProps.form.props));
    return { pageDoc, heroDoc, asideDoc, formDoc };
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
}

const chips = (doc) => [...doc.querySelectorAll("section ul a")];
const topicOf = (a) => new URL(a.getAttribute("href")).searchParams.get("text").split("\n").at(-1);

test("defaults: the same visible text, photos and links as the in-code copy", async () => {
  const { pageDoc, heroDoc, asideDoc, formDoc } = await renderContact(undefined);
  assert.equal(text(heroDoc.querySelector("h1")), contactHero.title);
  assert.equal(text(heroDoc.querySelector("h1 + p")), contactHero.intro);
  assert.deepEqual([...heroDoc.querySelectorAll("img")].map((img) => img.getAttribute("src")), ["/images/hero/home-lofoten.webp", defaults.contactPage.hero.cardImage.src]);
  assert.equal(text(formDoc.querySelector("h2")), inquiry.title);
  assert.equal(text(formDoc.querySelector("h2 + p")), inquiry.intro);
  assert.equal(text(formDoc.querySelector('button[type="submit"]')), inquiry.submit);
  assert.equal(text(asideDoc.querySelector("h2")), contactAside.title);
  assert.deepEqual([...asideDoc.querySelectorAll("li")].map(text).slice(0, contactAside.items.length), contactAside.items);
  const pill = asideDoc.querySelector("a.action");
  assert.match(text(pill), new RegExp(`^${contactAside.cta.label}`));
  assert.equal(new URL(pill.href).searchParams.get("text"), contactAside.cta.message);
  assert.equal(text(pageDoc.querySelector("#quick-title")), quickContact.title);
  assert.deepEqual(chips(pageDoc).map(text), [...quickContact.topics]);
});

test("a changed contactPage changes the hero, form, aside and chip texts and links", async () => {
  const base = defaults.contactPage;
  const data = {
    hero: { ...base.hero, title: "דברו איתנו", intro: "פתיח חדש", image: base.hero.cardImage, cardImage: base.hero.image },
    form: { title: "טופס חדש", intro: "פתיח טופס", submit: "שליחה בוואטסאפ" },
    aside: { title: "כרטיס חדש", items: [{ id: "a", order: 0, visible: true, text: "שירות אחד" }], action: "וואטסאפ עכשיו", message: "הודעה חדשה" },
    quick: { title: "נושאים", intro: "בחרו", topics: [{ id: "t", order: 0, visible: true, label: "ירח דבש" }] },
  };
  const { pageDoc, heroDoc, asideDoc, formDoc } = await renderContact(data);
  assert.equal(text(heroDoc.querySelector("h1")), "דברו איתנו");
  assert.equal(text(heroDoc.querySelector("h1 + p")), "פתיח חדש");
  assert.deepEqual([...heroDoc.querySelectorAll("img")].map((img) => img.getAttribute("src")), [base.hero.cardImage.src, base.hero.image.src]);
  assert.equal(text(formDoc.querySelector("h2")), "טופס חדש");
  assert.equal(text(formDoc.querySelector("h2 + p")), "פתיח טופס");
  assert.equal(text(formDoc.querySelector('button[type="submit"]')), "שליחה בוואטסאפ");
  assert.equal(text(asideDoc.querySelector("h2")), "כרטיס חדש");
  assert.equal(text(asideDoc.querySelector("li")), "שירות אחד");
  const pill = asideDoc.querySelector("a.action");
  assert.match(text(pill), /^וואטסאפ עכשיו/);
  assert.equal(new URL(pill.href).searchParams.get("text"), "הודעה חדשה");
  assert.equal(text(pageDoc.querySelector("#quick-title")), "נושאים");
  const [chip] = chips(pageDoc);
  assert.equal(text(chip), "ירח דבש");
  assert.equal(topicOf(chip), "נושא: ירח דבש");
});

test("hidden chips are not rendered and the chips follow `order`", async () => {
  const base = defaults.contactPage;
  const topics = [
    { id: "a", order: 2, visible: true, label: "שלישי" },
    { id: "b", order: 0, visible: true, label: "ראשון" },
    { id: "c", order: 1, visible: false, label: "מוסתר" },
  ];
  const { pageDoc } = await renderContact({ ...base, quick: { ...base.quick, topics } });
  assert.deepEqual(chips(pageDoc).map(text), ["ראשון", "שלישי"]);
  assert.doesNotMatch(pageDoc.body.textContent, /מוסתר/);
});
