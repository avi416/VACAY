import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const load = createLoader();
const { buildWhatsappMessage, buildWhatsappUrl, normalizeText, WHATSAPP_GREETING } = load("src/lib/whatsapp.ts");
const { inquiry, contactAside } = load("src/content/contact.ts");
const { whatsappUrl } = load("src/content/site.ts");

const empty = { name: "", phone: "", email: "", type: "", topic: "", passengers: "", party: "", when: "", flex: "", notes: "", port: "", cabin: "" };
const minimal = { ...empty, name: "דנה כהן", phone: "050-668-4262", passengers: "2" };
const { parsePrefill } = load("src/lib/contact-validation.ts");
const parsePrefillTopic = (query) => parsePrefill(new URLSearchParams(query)).topic;
const label = (key) => inquiry.fields[key].messageLabel; // CNT-3: the message has its own labels
const srcFiles = (dir = "src") => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const file = path.join(dir, entry.name);
  return entry.isDirectory() ? srcFiles(file) : /\.(ts|tsx)$/.test(entry.name) ? [file] : [];
});
const urlOf = (values) => new URL(buildWhatsappUrl(buildWhatsappMessage(values)));

function assertWhatsappTarget(url) {
  assert.equal(url.protocol, "https:");
  assert.equal(url.host, "wa.me");
  assert.equal(url.pathname, "/972506684262");
  assert.equal(url.hash, "");
  assert.deepEqual([...url.searchParams.keys()], ["text"]);
}

test("TC-E1-414 required fields only: greeting plus exactly three lines", () => {
  assert.equal(
    buildWhatsappMessage(minimal),
    [WHATSAPP_GREETING, `${label("name")}: דנה כהן`, `${label("phone")}: 050-668-4262`, `${label("passengers")}: 2`].join("\n"),
  );
  assert.equal(WHATSAPP_GREETING, "שלום VACAY, אשמח לקבל פרטים על חופשה או קרוז.");
});

test("TC-E1-414 every filled field appears once, with its label, in the §2.3 order", () => {
  const full = {
    name: "דנה כהן", phone: "+972506684262", email: "dana@example.com", type: "קרוז", topic: "יוון",
    passengers: "99", party: "זוג", when: "אוגוסט", flex: "כן", notes: "שורה 1\nשורה 2", port: "פיראוס", cabin: "מרפסת",
  };
  const lines = buildWhatsappMessage(full).split("\n");
  assert.equal(lines[0], WHATSAPP_GREETING);
  const order = ["name", "phone", "email", "type", "topic", "passengers", "party", "when", "flex", "notes", "port", "cabin"];
  const expected = order.flatMap((key) => `${label(key)}: ${full[key]}`.split("\n"));
  assert.deepEqual(lines.slice(1), expected);
  assert.ok(buildWhatsappMessage({ ...minimal, passengers: "1" }).endsWith(`${label("passengers")}: 1`));
});

test("CNT-3 the example message from copy-fixes-E1 §3.4 is built exactly, from the message labels", () => {
  // Fixture copied verbatim from .claude/org/content/copy-fixes-E1.md §3.4; the values are read back from it.
  const expected = fs.readFileSync("tests/fixtures/whatsapp-example-message.txt", "utf8").trimEnd();
  const [greeting, ...lines] = expected.split("\n");
  assert.equal(greeting, WHATSAPP_GREETING);
  const byLabel = Object.fromEntries(Object.entries(inquiry.fields).map(([key, field]) => [field.messageLabel, key]));
  const values = { ...empty, ...Object.fromEntries(lines.map((line) => { const [name, ...rest] = line.split(": "); return [byLabel[name], rest.join(": ")]; })) };
  assert.equal(Object.keys(values).length, 12, "every line maps to a field");
  assert.equal(buildWhatsappMessage(values), expected);
});

test("CNT-3 six message labels differ from the form labels; the form labels are unchanged", () => {
  const changed = Object.entries(inquiry.fields).filter(([, field]) => field.messageLabel !== field.label).map(([key]) => key);
  assert.deepEqual(changed, ["name", "phone", "type", "topic", "when", "cabin"]);
  assert.deepEqual(Object.values(inquiry.fields).map((field) => field.label), [
    "שם מלא", "טלפון / וואטסאפ", "דוא״ל", "מה תרצו לתכנן?", "יעד או סגנון מועדף", "מספר נוסעים", "הרכב הנוסעים", "מועד מועדף", "גמישות בתאריכים", "בקשות מיוחדות", "נמל יציאה או עיר בטיול", "העדפה לחדר",
  ]);
  for (const field of Object.values(inquiry.fields)) assert.doesNotMatch(field.messageLabel, /\?/);
});

test("CNT-3 the neutral first option (empty value) never enters the message", () => {
  const message = buildWhatsappMessage({ ...minimal, type: "", flex: "", cabin: "" });
  for (const key of ["type", "flex", "cabin"]) {
    assert.ok(!message.includes(inquiry.fields[key].messageLabel), key);
    assert.ok(!message.includes(inquiry.fields[key].emptyOption), key);
  }
  assert.deepEqual(["type", "flex", "cabin"].map((key) => inquiry.fields[key].emptyOption), ["בחרו סוג חופשה", "בחרו אפשרות", "בחרו העדפה"]);
});

test("CNT-6 without passengers only the greeting, name and phone remain", () => {
  assert.equal(buildWhatsappMessage({ ...minimal, passengers: "" }).split("\n").length, 3);
});

test("TC-E1-402 TC-E1-414 port and cabin appear only for cruise types", () => {
  const hidden = { ...minimal, port: "ברצלונה", cabin: "סוויטה" };
  for (const type of ["חופשה בחו״ל", ""]) {
    const message = buildWhatsappMessage({ ...hidden, type });
    assert.ok(!message.includes("ברצלונה") && !message.includes("סוויטה"), type);
  }
  for (const type of ["קרוז", "קרוז בשילוב טיול קיים"]) {
    const message = buildWhatsappMessage({ ...hidden, type });
    assert.ok(message.includes(`${label("port")}: ברצלונה`) && message.includes(`${label("cabin")}: סוויטה`), type);
  }
});

test("TC-E1-411 WA-01 hostile input never changes the host, the number or the parameters", () => {
  const hostile = [
    { name: "https://evil.com" }, { topic: "//evil.com" }, { name: "javascript:alert(1)" }, { party: "@evil" },
    { notes: "a\r\nb" }, { notes: "https://wa.me/972500000000?text=x" }, { topic: "x&phone=972500000000" },
    { notes: "x#frag" }, { topic: "?text=evil&a=b" }, { notes: "%26text%3Devil" }, { name: "x\u0000&y=1" },
  ];
  for (const patch of hostile) assertWhatsappTarget(urlOf({ ...minimal, ...patch }));
  assert.ok(buildWhatsappUrl("x").startsWith(`${whatsappUrl}?text=`));
});

test("TC-E1-412 WA-02 the text round-trips exactly through the URL, encoded once", () => {
  const notes = "& # ? % + = / \" ' 👨‍👩‍👧 שָׁלוֹם <script>alert(1)</script> a\u00A0b\nשורה שנייה 100%";
  const values = { ...minimal, name: "דנה & כהן #1", notes };
  const message = buildWhatsappMessage(values);
  const out = buildWhatsappUrl(message);
  const url = new URL(out);
  assertWhatsappTarget(url);
  assert.equal(url.searchParams.get("text"), message);
  assert.equal(decodeURIComponent(out.split("?text=")[1]), message);
  assert.ok(message.includes(notes), "newlines and symbols are kept");
  assert.ok(!out.includes("%25") || out.split("%25").length - 1 === (message.match(/%/g) || []).length, "no double encoding");
  for (const raw of ["&", "#", "+", " ", "\n", "?", "="]) assert.ok(!out.split("?text=")[1].includes(raw), `raw ${JSON.stringify(raw)}`);
  assert.equal(buildWhatsappUrl("a+b & c#d\n😀"), `${whatsappUrl}?text=a%2Bb%20%26%20c%23d%0A%F0%9F%98%80`);
});

test("TC-E1-413 WA-03 control and bidi characters are stripped, text is NFC and trimmed", () => {
  const values = { ...minimal, name: "  דנה\u202E כהן\u0000\u0007  ", topic: "\u2066e\u0301\u2069", party: "   ", notes: "  א\r\nב\tג\rד  " };
  const message = buildWhatsappMessage(values);
  assert.ok(!/[\u0000-\u0009\u000B-\u001F\u202A-\u202E\u2066-\u2069]/.test(message));
  assert.ok(message.includes(`${label("name")}: דנה כהן\n`));
  assert.ok(message.includes(`${label("topic")}: é\n`), "NFC");
  assert.ok(!message.includes(label("party")), "whitespace-only field is dropped");
  assert.ok(message.endsWith(`${label("notes")}: א\nב ג\nד`), "CRLF and CR become LF, tab becomes a space");
  assert.equal(normalizeText("שָׁ"), "שָׁ".normalize("NFC"));
});

test("TC-E1-413 a lone surrogate in any text field never throws and is dropped", () => {
  const { validateContact } = load("src/lib/contact-validation.ts");
  for (const key of ["name", "phone", "email", "topic", "party", "when", "notes", "port"]) {
    for (const lone of ["\uD83D", "\uDC00"]) {
      const values = { ...minimal, type: "קרוז", [key]: `${minimal[key] || "יוון"}${lone} x` };
      assert.doesNotThrow(() => validateContact(values), `${key} ${escape(lone)}`);
      const url = new URL(buildWhatsappUrl(buildWhatsappMessage(values)));
      assert.ok(!/[\uD800-\uDFFF]/.test(url.searchParams.get("text")), key);
    }
  }
  assert.equal(normalizeText("a😀b"), "a😀b", "a valid pair is kept");
});

test("TC-E1-413 C1 controls and invisible marks are removed, ZWJ is kept", () => {
  assert.equal(normalizeText("a\u0085b\u0080c\u009Fd"), "abcd");
  assert.equal(parsePrefillTopic("topic=יוון%C2%85טלפון:%20000"), "יווןטלפון: 000");
  assert.equal(normalizeText("a\u200Bb\u200Ec\u200Fd\u061Ce\u2060f"), "abcdef");
  const family = "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67";
  assert.equal(normalizeText(family), family);
});

test("TC-E1-413 tab, vertical tab and form feed separate words instead of joining them", () => {
  assert.equal(normalizeText("דנה\tכהן"), "דנה כהן");
  assert.equal(normalizeText("דנה\vכהן\fלוי"), "דנה כהן לוי");
  assert.equal(normalizeText("א\tב", true), "א ב");
});

test("TC-E1-411 CR, VT, FF, NEL, U+2028 and U+2029 in a single-line field do not create a line", () => {
  for (const sep of ["\r", "\r\n", "\v", "\f", "\u2028", "\u2029", "\u0085"]) {
    const message = buildWhatsappMessage({ ...minimal, topic: `יוון${sep}טלפון: 000` });
    assert.equal(message.split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/).length, 5, escape(sep));
  }
});

test("TC-E1-411 single-line fields cannot forge an extra message line", () => {
  const message = buildWhatsappMessage({ ...minimal, topic: "יוון\nטלפון: 000" });
  assert.ok(message.includes(`${label("topic")}: יוון טלפון: 000`));
  assert.equal(message.split("\n").length, 5);
});

test("TC-E1-424 L5 the contact aside CTA goes through the builder", () => {
  assert.equal(contactAside.cta.href, buildWhatsappUrl("שלום, אשמח לתכנן חופשה עם VACAY"));
  assertWhatsappTarget(new URL(contactAside.cta.href));
  assert.equal(new URL(contactAside.cta.href).searchParams.get("text"), "שלום, אשמח לתכנן חופשה עם VACAY");
});

test("TC-E1-411 WA-01 the wa.me host is defined once in src", () => {
  const hits = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (/\.(ts|tsx)$/.test(entry.name) && fs.readFileSync(file, "utf8").includes("wa.me")) hits.push(path.relative("src", file).replaceAll("\\", "/"));
    }
  };
  walk("src");
  assert.deepEqual(hits.filter((file) => file !== "content/site.ts"), []);
});

test("U7a-1 no runtime import cycle anywhere in src (import and export … from)", () => {
  const resolve = (from, spec) => {
    const base = spec.startsWith("@/") ? path.resolve("src", spec.slice(2)) : path.resolve(path.dirname(from), spec);
    return [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")].find((file) => fs.existsSync(file));
  };
  const deps = (file) => [...fs.readFileSync(file, "utf8").matchAll(/^(?:import|export) (?!type )[^"';]*?from ["']([^"']+)["']|^import ["']([^"']+)["']/gm)]
    .map((match) => match[1] ?? match[2]).filter((spec) => spec.startsWith(".") || spec.startsWith("@/")).map((spec) => resolve(file, spec)).filter(Boolean);
  const done = new Set();
  const visit = (file, stack) => {
    assert.ok(!stack.includes(file), `cycle: ${[...stack, file].map((f) => path.relative("src", f)).join(" -> ")}`);
    if (done.has(file)) return;
    for (const dep of deps(file)) visit(dep, [...stack, file]);
    done.add(file);
  };
  const files = srcFiles().map((file) => path.resolve(file));
  assert.ok(files.length > 20);
  for (const file of files) visit(file, []);
  assert.ok(deps(path.resolve("src/lib/whatsapp.ts")).some((dep) => dep.endsWith("contact-fields.ts")), "the scan sees imports");
});

test("U7a-2 the greeting is defined exactly once in src and used by site.ts and the builder", () => {
  const { whatsappHref } = load("src/content/site.ts");
  assert.equal(new URL(whatsappHref).searchParams.get("text"), WHATSAPP_GREETING);
  const copies = srcFiles().filter((file) => fs.readFileSync(file, "utf8").includes("אשמח לקבל פרטים על חופשה או קרוז"));
  assert.deepEqual(copies.map((file) => file.replaceAll("\\", "/")), ["src/content/contact-fields.ts"]);
});
