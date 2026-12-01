// CNT-4 and CNT-8: the approved labels and descriptions (copy-fixes-E1 §4, §7; w2-content final texts).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const load = createLoader();

test("CNT-4 the five CTA labels say where they lead", () => {
  const { dialogCopy, quizLabel } = load("src/content/shared.ts");
  const { contactAside } = load("src/content/contact.ts");
  // tripCta: the approved short fallback, because the full label wraps at 320px.
  assert.deepEqual([dialogCopy.tripCta, dialogCopy.shipCta, dialogCopy.placeCta, contactAside.cta.label, quizLabel],
    ["להצעה בוואטסאפ", "להצעה לקרוז הזה בוואטסאפ", "להצעה אישית בוואטסאפ", "דברו איתנו ישירות בוואטסאפ", "לטופס ההתאמה"]);
  for (const page of ["vacations", "cruises", "destinations", "about"]) {
    const content = load(`src/content/${page}.ts`);
    const action = Object.values(content).find((value) => value?.action?.label === quizLabel);
    assert.ok(action, `${page} uses quizLabel`);
    assert.ok(action.action.href.startsWith("/contact"), `${page}: the label matches its target, the form`);
  }
});

test("CNT-8 the inner pages' meta descriptions are their own text, 120-155 characters, and differ from the page intro", () => {
  // updated 2026-11-30: descriptions moved to content settings (E4-04)
  const { seo } = load("src/lib/content/defaults.ts").defaults.settings;
  for (const [page, hero] of [["vacations", "vacationsHero"], ["cruises", "cruisesHero"]]) {
    const description = seo[page]?.description;
    assert.ok(description, page);
    assert.ok(description.length >= 120 && description.length <= 155, `${page}: ${description.length}`);
    assert.notEqual(description, load(`src/content/${page}.ts`)[hero].intro, page);
  }
});

test("CNT-8 the 404 sentence links to the home page with <Link>", () => {
  assert.match(fs.readFileSync("src/app/not-found.tsx", "utf8"), /אפשר <Link href="\/"[^>]*>לחזור לדף הבית<\/Link> או ליצור קשר\./);
});
