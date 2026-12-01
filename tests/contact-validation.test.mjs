import assert from "node:assert/strict";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const load = createLoader();
const v = load("src/lib/contact-validation.ts");
const { validateContact, parsePrefill } = v;

const empty = { name: "", phone: "", email: "", type: "", topic: "", passengers: "", party: "", when: "", flex: "", notes: "", port: "", cabin: "" };
const minimal = { ...empty, name: "דנה כהן", phone: "050-668-4262", passengers: "2" };
/** A valid Israeli number at exactly MAX_PHONE (23) characters. */
const PHONE_23 = "+972 - 50 - 668 - 42 62";
const errorKeys = (patch) => Object.keys(validateContact({ ...minimal, ...patch }));
const hebrew = /[֐-׿]/;

test("TC-E1-407 limits are the QA-Q2/QA-Q2b/QA-Q2c constants", () => {
  assert.deepEqual(
    [v.MIN_NAME, v.MAX_NAME, v.MAX_PHONE, v.MAX_PASSENGERS, v.MAX_TOPIC, v.MAX_NOTES, v.MAX_URL_LENGTH],
    [2, 90, 23, 50, 160, 500, 8000], // owner 2026-11-30: passengers 1-50
  );
  assert.equal(v.MAX_MESSAGE, undefined);
});

test("TC-E1-407 CNT-6 only name and phone are required", () => {
  assert.deepEqual(validateContact(minimal), {});
  assert.deepEqual(validateContact({ ...minimal, passengers: "" }), {}, "passengers is optional");
  assert.deepEqual(Object.keys(validateContact(empty)).sort(), ["name", "phone"]);
  for (const message of Object.values(validateContact(empty))) assert.match(message, hebrew);
});

test("TC-E1-407 name: 2–90 characters after trimming", () => {
  for (const name of ["דנה כהן", "דנ", "א".repeat(v.MAX_NAME)]) assert.deepEqual(errorKeys({ name }), [], name);
  for (const name of ["א", "", "   ", "א".repeat(v.MAX_NAME + 1), " א "]) assert.deepEqual(errorKeys({ name }), ["name"], name);
});

test("TC-E1-407 WA-05 owner 2026-11-30: an Israeli phone, with spaces or dashes, within MAX_PHONE", () => {
  for (const phone of ["050-668-4262", "+972506684262", "0506684262", "050 668 4262", "050-1234567", "+972 50-123-4567", "02-6234567", "03 1234567", "077-1234567", PHONE_23]) {
    assert.deepEqual(errorKeys({ phone }), [], phone);
  }
  for (const phone of ["12345", "abc", "+", "", "   ", "123456", "1234567", "+" + "9".repeat(v.MAX_PHONE - 1), "+" + "9".repeat(v.MAX_PHONE), "050-668-426-", "-0506684262", "050_6684262",
    "050-123456", "050-12345678", "0123456789", "06-1234567", "+97205012345678"]) {
    assert.deepEqual(errorKeys({ phone }), ["phone"], JSON.stringify(phone));
  }
});

test("owner 2026-11-30: a number abroad, + or 00 then 8-15 digits, with spaces, dashes or brackets", () => {
  for (const phone of ["+1 212 555 0100", "+44 20 7946 0958", "+44 (20) 7946-0958", "0044 20 7946 0958", "+1 (212) 555-0100", "+12345678", "+123456789012345", "00972 50 668 4262"]) {
    assert.deepEqual(errorKeys({ phone }), [], phone);
  }
  for (const phone of ["+1234567", "+1234567890123456", "+44 abc 7946", "phone +44", "+0 20 7946 0958", "+972 12 345 6789", "+44 20 7946 0958 -", "+(44) 20 7946 0958 x1"]) {
    assert.deepEqual(errorKeys({ phone }), ["phone"], JSON.stringify(phone));
  }
  assert.equal(validateContact({ ...minimal, phone: "abc" }).phone, "נא להזין מספר טלפון תקין (ישראלי או בינלאומי עם +)");
});

test("TC-E1-407 email is optional, checked for format and length", () => {
  for (const email of ["", "a@b.co", "name+site@example.co.il", "a".repeat(v.MAX_EMAIL - 6) + "@b.com"]) assert.deepEqual(errorKeys({ email }), [], email);
  for (const email of ["a@b", "invalid@", "x@-example.com", "x@example..com", ".x@example.com", "x.@example.com", "x x@example.com", "a".repeat(v.MAX_EMAIL - 5) + "@b.com"]) {
    assert.deepEqual(errorKeys({ email }), ["email"], email);
  }
});

test("TC-E1-407 CNT-6 passengers: empty, or whole numbers 1..MAX_PASSENGERS only", () => {
  for (const passengers of ["", "1", "2", String(v.MAX_PASSENGERS)]) assert.deepEqual(errorKeys({ passengers }), [], passengers);
  for (const passengers of ["0", String(v.MAX_PASSENGERS + 1), "-3", "2.5", " ", "abc", "1e2", " 5 ", "٣"]) {
    assert.deepEqual(errorKeys({ passengers }), ["passengers"], passengers);
  }
});

test("TC-E1-407 QA-Q3 every optional text field is blocked one character past its limit", () => {
  const limits = { topic: v.MAX_TOPIC, party: v.MAX_PARTY, when: v.MAX_WHEN, notes: v.MAX_NOTES };
  for (const [key, max] of Object.entries(limits)) {
    assert.deepEqual(errorKeys({ [key]: "ת".repeat(max) }), [], `${key} at ${max}`);
    assert.deepEqual(errorKeys({ [key]: "ת".repeat(max + 1) }), [key], `${key} at ${max + 1}`);
  }
  const cruise = { type: "קרוז" };
  assert.deepEqual(errorKeys({ ...cruise, port: "נ".repeat(v.MAX_PORT) }), []);
  assert.deepEqual(errorKeys({ ...cruise, port: "נ".repeat(v.MAX_PORT + 1) }), ["port"]);
});

test("TC-E1-408 type, flex and cabin accept only their option lists", () => {
  for (const type of ["חופשה בחו״ל", "קרוז", "קרוז בשילוב טיול קיים"]) assert.deepEqual(errorKeys({ type }), [], type);
  assert.deepEqual(errorKeys({ flex: "כן" }), []);
  assert.deepEqual(errorKeys({ type: "קרוז", cabin: "מרפסת" }), []);
  // CNT-3: the neutral first option ("") of each select is valid, also with a cruise type.
  assert.deepEqual(errorKeys({ type: "", flex: "", cabin: "" }), []);
  assert.deepEqual(errorKeys({ type: "קרוז", flex: "", cabin: "" }), []);
  for (const bad of ["evil", "<b>", "קרוזים"]) {
    assert.deepEqual(errorKeys({ type: bad }), ["type"], bad);
    assert.deepEqual(errorKeys({ flex: bad }), ["flex"], bad);
    assert.deepEqual(errorKeys({ type: "קרוז", cabin: bad }), ["cabin"], bad);
  }
});

test("TC-E1-402 cruise-only fields are not validated for a non-cruise type", () => {
  const hidden = { port: "נ".repeat(v.MAX_PORT + 1), cabin: "evil" };
  assert.deepEqual(errorKeys({ ...hidden, type: "חופשה בחו״ל" }), []);
  assert.deepEqual(errorKeys({ ...hidden, type: "" }), []);
  assert.deepEqual(errorKeys({ ...hidden, type: "קרוז בשילוב טיול קיים" }).sort(), ["cabin", "port"]);
});

const { buildWhatsappMessage, buildWhatsappUrl } = load("src/lib/whatsapp.ts");
const urlLength = (values) => buildWhatsappUrl(buildWhatsappMessage(values)).length;
const full = {
  name: "א".repeat(v.MAX_NAME), phone: PHONE_23, email: "a".repeat(v.MAX_EMAIL - 6) + "@b.com",
  type: "קרוז בשילוב טיול קיים", topic: "ת".repeat(v.MAX_TOPIC - 2) + "😀", passengers: String(v.MAX_PASSENGERS),
  party: "פ".repeat(v.MAX_PARTY), when: "מ".repeat(v.MAX_WHEN), flex: "טרם החלטנו", notes: "ה".repeat(v.MAX_NOTES),
  port: "נ".repeat(v.MAX_PORT), cabin: "פתוחים להמלצות",
};
const tooLongMessage = "ההודעה ארוכה מדי. קצרו את הבקשות המיוחדות";

/** `full` with notes (MAX_NOTES characters) tuned so the encoded URL is exactly `target`: "–" encodes to 9, "ה" to 6, "a" to 1. */
function withUrlLength(target) {
  const delta = target - urlLength(full);
  for (let ascii = 0; ascii < 3; ascii += 1) {
    const dashes = (delta + 5 * ascii) / 3;
    if (Number.isInteger(dashes) && dashes >= 0 && dashes + ascii <= v.MAX_NOTES) {
      const notes = "–".repeat(dashes) + "ה".repeat(v.MAX_NOTES - dashes - ascii) + "a".repeat(ascii);
      return { ...full, notes };
    }
  }
  throw new Error(`cannot reach ${target}`);
}

test("TC-E1-415 a Hebrew form filled to every limit passes and no field is cut", () => {
  assert.deepEqual(validateContact(full), {});
  assert.ok(urlLength(full) <= v.MAX_URL_LENGTH, `${urlLength(full)}`);
  assert.ok(buildWhatsappMessage(full).includes(full.topic) && buildWhatsappMessage(full).includes(full.notes), "no field is cut");
});

test("TC-E1-415 QA-Q2c the URL budget is enforced on both sides of MAX_URL_LENGTH", () => {
  const atLimit = withUrlLength(v.MAX_URL_LENGTH);
  const overLimit = withUrlLength(v.MAX_URL_LENGTH + 1);
  assert.equal(urlLength(atLimit), v.MAX_URL_LENGTH);
  assert.equal(urlLength(overLimit), v.MAX_URL_LENGTH + 1);
  assert.deepEqual(validateContact(atLimit), {});
  assert.deepEqual(validateContact(overLimit), { notes: tooLongMessage });
});

test("TC-E1-415 QA-Q2d a Hebrew form at every limit with ₪ and – in the notes is blocked, never truncated", () => {
  const heavy = { ...full, notes: "₪–".repeat(v.MAX_NOTES / 2) };
  assert.ok(urlLength(heavy) > v.MAX_URL_LENGTH, `${urlLength(heavy)}`);
  assert.deepEqual(validateContact(heavy), { notes: tooLongMessage });
  assert.ok(buildWhatsappMessage(heavy).includes(heavy.notes.trim()), "the builder keeps the full text");
});

test("TC-E1-415 a realistic full form passes", () => {
  const realistic = {
    name: "דנה כהן", phone: "050-668-4262", email: "dana@example.com", type: "קרוז", topic: "יוון והאיים",
    passengers: "4", party: "זוג ושני ילדים בני 6 ו־10", when: "אוגוסט 2027", flex: "כן",
    notes: "חשוב לנו חדר משפחתי, מועדון ילדים בספינה ויום אחד חופשי באתונה. תקציב של כ־20,000 ₪.", port: "פיראוס", cabin: "מרפסת",
  };
  assert.deepEqual(validateContact(realistic), {});
  assert.ok(urlLength(realistic) < v.MAX_URL_LENGTH);
});

test("TC-E1-403 parsePrefill fills type from the allowlist and topic as text", () => {
  assert.deepEqual(parsePrefill(new URLSearchParams("type=קרוז&topic=ברצלונה")), { type: "קרוז", topic: "ברצלונה" });
  assert.deepEqual(parsePrefill(new URLSearchParams(`type=${encodeURIComponent("קרוז בשילוב טיול קיים")}`)), { type: "קרוז בשילוב טיול קיים" });
  assert.deepEqual(parsePrefill(new URLSearchParams("")), {});
});

test("TC-E1-404 WA-08 parsePrefill ignores anything outside the allowlist and every other parameter", () => {
  for (const query of ["type=<script>", "type=%00", "type=", "type=קרוז%20", "type=קרוזים", "type=__proto__", "constructor[x]=1", "name=דנה&phone=0501234567", "__proto__[type]=קרוז"]) {
    const prefill = parsePrefill(new URLSearchParams(query));
    assert.deepEqual(prefill, {}, query);
    assert.equal(Object.getPrototypeOf(prefill), Object.prototype);
  }
  assert.deepEqual(parsePrefill(new URLSearchParams("type=קרוז&type=חופשה")), { type: "קרוז" });
});

test("TC-E1-405 parsePrefill caps topic at MAX_TOPIC, on one line, never mid-character", () => {
  assert.equal(parsePrefill(new URLSearchParams({ topic: "ב".repeat(500) })).topic.length, v.MAX_TOPIC);
  assert.equal(parsePrefill(new URLSearchParams({ topic: "<img src=x onerror=alert(1)>" })).topic, "<img src=x onerror=alert(1)>");
  assert.equal(parsePrefill(new URLSearchParams("topic=%0A%0Awww.evil.com")).topic, "www.evil.com");
  assert.equal(parsePrefill(new URLSearchParams({ topic: "יוון\nטלפון: 000" })).topic, "יוון טלפון: 000");
  const emoji = parsePrefill(new URLSearchParams({ topic: "א".repeat(v.MAX_TOPIC - 1) + "😀" })).topic;
  assert.equal(emoji, "א".repeat(v.MAX_TOPIC - 1), "a split surrogate pair is dropped");
  assert.equal(parsePrefill(new URLSearchParams({ topic: "   " })).topic, undefined);
});
