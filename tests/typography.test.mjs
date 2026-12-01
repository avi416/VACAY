// design-spec v2.5 Q2: the " · " separator never starts a line; the /cruises sections side by side from xl.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import createLoader from "./load-source.cjs";

const { keepSeparator } = createLoader()("src/lib/typography.ts");

test("Q2: keepSeparator puts a no-break space before every ' · ' and a normal space after it", () => {
  assert.equal(keepSeparator("תאילנד · פוקט, קוסמוי וקראבי"), "תאילנד · פוקט, קוסמוי וקראבי");
  assert.equal(keepSeparator("a · b · c"), "a · b · c");
  assert.equal(keepSeparator("בלי מפריד"), "בלי מפריד");
  assert.equal(keepSeparator("a·b"), "a·b", "only the spaced separator");
});

test("Q2: headings and card titles with ' · ' render through the helper", () => {
  const cruises = readFileSync("src/app/cruises/page.tsx", "utf8");
  // updated 2026-12-01: E6 U-E1, the heading is the published cruisesPage.headings.future.
  assert.match(cruises, /\{keepSeparator\(headings\.future\.title\)\}<\/SplitHeading>/);
  assert.match(cruises, /\{keepSeparator\(item\.title\)\}<\/h3>/);
  const trip = readFileSync("src/components/sections/TripCard.tsx", "utf8");
  assert.match(trip, /\{keepSeparator\(card\.titleHe\)\}<\/Heading>/);
  assert.match(trip, /\{keepSeparator\(card\.titleEn\)\}<\/bdi><\/p>/);
  // The WhatsApp request keeps the raw title (no NBSP in the message).
  // updated 2026-11-30: E4-13b passes the published WhatsApp settings (`wa`) as the third argument.
  // updated 2026-12-01: E6-D5 (U-C), the topic is the item's ctaTopic, else the raw title; neither goes through keepSeparator.
  assert.match(trip, /whatsappRequestHref\("יעד", card\.ctaTopic\?\.trim\(\) \|\| card\.titleHe, wa\)/);
});

test("Q2 (owner 2026-11-30): abroad and future are separate site-pattern sections; the two news items sit side by side from xl", () => {
  const cruises = readFileSync("src/app/cruises/page.tsx", "utf8");
  assert.match(cruises, /<SplitHeading id="abroad-title">/);
  assert.match(cruises, /<SplitHeading id="future-title">/);
  assert.match(cruises, /<ul className="grid gap-xl xl:grid-cols-2">/);
  assert.match(cruises, /border-t border-edge/);
  assert.doesNotMatch(cruises, /xl:grid-cols-2"\)\}/, "no shared two-column wrapper around the sections");
  assert.ok(cruises.indexOf('aria-labelledby="abroad-title"') < cruises.indexOf('aria-labelledby="future-title"'));
});
