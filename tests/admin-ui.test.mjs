// The admin screen (E4-10, architecture-E4 §5): semantic markup, labels, error wiring, delete confirmation, keyboard
// drop zone, no <div onClick>, Hebrew-only UI. Renders the real components with the real defaults in JSDOM.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement, useEffect, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM, VirtualConsole } from "jsdom";
import axe from "axe-core";
import createLoader from "./load-source.cjs";

const ADMIN = "src/components/admin";
const router = { push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} };
const load = createLoader({ "next/navigation": { useRouter: () => router, usePathname: () => "/admin" }, "server-only": {} });
const { AdminScreen } = load(`${ADMIN}/AdminScreen.tsx`);
const { AdminShell } = load(`${ADMIN}/AdminHeader.tsx`);
const { LoginForm } = load(`${ADMIN}/LoginForm.tsx`);
const { EditorContext, TextField } = load(`${ADMIN}/Fields.tsx`);
const Panels = { ...load(`${ADMIN}/Panels.tsx`), ...load(`${ADMIN}/ImagesPanel.tsx`) };
const { defaults } = load("src/lib/content/defaults.ts");

const dom = (html) => new JSDOM(`<!doctype html><html lang="he" dir="rtl"><body>${html}</body></html>`).window.document;
const editor = (issues = new Map()) => ({
  data: defaults, set() {}, issues, confirm: async () => false, upload: async () => ({ error: "" }), discardUpload() {}, previews: new Map(),
});
const inEditor = (element, issues) => createElement(EditorContext, { value: editor(issues) }, element);
const panelDocs = () => ["HomePanel", "VacationsPanel", "CruisesPanel", "ImagesPanel", "BusinessPanel"]
  .map((name) => [name, dom(renderToStaticMarkup(inEditor(createElement(Panels[name]))))]);
// updated 2026-11-30: the header (with the <h1>) moved out of AdminScreen into the static shell (E4-13a).
// updated 2026-12-02: the header became the shell (top bar, side menu, <main>), which also holds the view.
const screen = (initialView = "home") => dom(renderToStaticMarkup(createElement(AdminShell, { initialView, logout: async () => {} }, createElement(AdminScreen, { initial: defaults, unpublished: ["home"] }))));
const login = () => dom(renderToStaticMarkup(createElement(LoginForm)));

test("the screen has exactly one <h1>, and the login form adds none", () => {
  assert.equal(screen().querySelectorAll("h1").length, 1);
  assert.equal(login().querySelectorAll("h1").length, 0);
});

test("every field on every category and on the login has a linked <label>", () => {
  for (const [name, doc] of [...panelDocs(), ["AdminScreen", screen()], ["LoginForm", login()]]) {
    const fields = [...doc.querySelectorAll("input, textarea, select")].filter((field) => field.type !== "hidden");
    // updated 2026-12-01 (P-D9): the login has no fields (Google link, or one dev-mock button).
    assert.ok(!["HomePanel", "BusinessPanel"].includes(name) || fields.length > 0, `${name}: no fields rendered`); // list items start folded
    for (const field of fields) {
      const linked = field.id && [...doc.querySelectorAll("label")].find((label) => label.htmlFor === field.id);
      assert.ok(linked || field.getAttribute("aria-label"), `${name}: ${field.outerHTML.slice(0, 120)} has no label`);
      if (field.type !== "file") assert.ok(linked, `${name}: ${field.name} needs a <label htmlFor>`);
    }
  }
});

test("a field with an error is aria-invalid and described by the visible Hebrew message", () => {
  const issues = new Map([["home.hero.title", ["חובה למלא כותרת."]]]);
  const doc = dom(renderToStaticMarkup(inEditor(createElement(TextField, { path: ["home", "hero", "title"], label: "כותרת" }), issues)));
  const input = doc.querySelector('input[name="home.hero.title"]');
  assert.equal(input.getAttribute("aria-invalid"), "true");
  const message = doc.getElementById(input.getAttribute("aria-describedby"));
  assert.equal(message?.textContent, "חובה למלא כותרת.");
  const clean = dom(renderToStaticMarkup(inEditor(createElement(TextField, { path: ["home", "hero", "title"], label: "כותרת" })))).querySelector("input");
  assert.equal(clean.hasAttribute("aria-invalid"), false);
});

/** Renders `element` with react-dom/client in a JSDOM window with a working <dialog>; `run` gets the window and act. */
async function inBrowser(element, run) {
  const window = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { pretendToBeVisual: true }).window;
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new window.Event("close")); };
  const globals = { window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: (cb) => setTimeout(cb, 0) };
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const root = createRoot(window.document.getElementById("root"));
    await act(async () => root.render(element));
    await run(window, act);
    await act(async () => root.unmount());
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
}

test("delete asks first in a native <dialog>; cancelling keeps the item", async () => {
  await inBrowser(createElement(AdminScreen, { initial: defaults, initialView: "home" }), async (window, act) => { // 2026-12-01 P-D7: open the home area
    const deletes = () => [...window.document.querySelectorAll("button")].filter((button) => !button.closest("dialog") && button.textContent.startsWith("מחיקה"));
    const before = deletes().length;
    assert.ok(before > 0, "the home category shows delete buttons");
    await act(async () => deletes()[0].click());
    const dialog = window.document.querySelector("dialog");
    assert.ok(dialog?.hasAttribute("open"), "a <dialog> opened");
    assert.match(dialog.querySelector("h2").textContent, /^למחוק את/);
    const cancel = [...dialog.querySelectorAll("button")].find((button) => button.textContent === "ביטול");
    await act(async () => cancel.click());
    assert.equal(dialog.hasAttribute("open"), false);
    assert.equal(deletes().length, before, "nothing was deleted");
  });
});

// E4-R1b (design-lead #3): a destructive confirm opens on the safe button, so one Enter never deletes.
test("delete and \"ביטול השינויים\" open their danger confirm with focus on the cancel button", async () => {
  await inBrowser(createElement(AdminScreen, { initial: defaults, unpublished: ["home"], initialView: "home" }), async (window, act) => {
    const outside = (text) => [...window.document.querySelectorAll("button")].find((button) => !button.closest("dialog") && button.textContent.startsWith(text));
    for (const [text, cancel] of [["מחיקה", "ביטול"], ["ביטול השינויים", "השארת השינויים"]]) {
      await act(async () => outside(text).click());
      const dialog = window.document.querySelector("dialog");
      assert.ok(dialog.hasAttribute("open"), text);
      assert.equal(window.document.activeElement?.textContent, cancel, `${text}: focus starts on the cancel button`);
      await act(async () => window.document.activeElement.click());
      assert.equal(dialog.hasAttribute("open"), false);
    }
  });
});

// E4-R1b (design-lead #1): a list inside a group was h3 in h3. The outline must never skip a level, and a heading must
// never sit inside a section labelled by a heading of the same or a deeper level.
function outlineProblems(doc) {
  const problems = [];
  let previous = 0;
  for (const heading of doc.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const level = Number(heading.tagName[1]);
    if (previous && level > previous + 1) problems.push(`skip h${previous} -> h${level}: ${heading.textContent}`);
    previous = level;
    for (let section = heading.parentElement?.closest("section"); section; section = section.parentElement?.closest("section")) {
      const owner = doc.getElementById(section.getAttribute("aria-labelledby") ?? "");
      if (!owner || owner === heading || !/^H[1-6]$/.test(owner.tagName)) continue;
      if (Number(owner.tagName[1]) >= level) problems.push(`h${level} "${heading.textContent}" inside ${owner.tagName.toLowerCase()} "${owner.textContent}"`);
    }
  }
  return problems;
}

test("the heading outline has no skips and no same-level nesting, with nested lists open", () => {
  const { issuePath } = load(`${ADMIN}/model.ts`);
  const nested = new Map([[issuePath(["israelVacations", 0, "dialog", "cards", 0, "titleHe"]), ["חובה."]]]);
  const vacations = dom(`<h1>ניהול</h1><h2>קטגוריה</h2>${renderToStaticMarkup(inEditor(createElement(Panels.VacationsPanel), nested))}`);
  assert.ok(vacations.querySelector("h6"), "the nested cards list rendered open");
  for (const [name, doc] of [["AdminScreen", screen()], ["VacationsPanel (nested open)", vacations],
    ...panelDocs().map(([name, doc]) => [name, dom(`<h1>ניהול</h1><h2>קטגוריה</h2>${doc.body.innerHTML}`)])]) {
    assert.deepEqual(outlineProblems(doc), [], name);
  }
});

const discardButton = (doc) => [...doc.querySelectorAll("button")].find((button) => !button.closest("dialog") && button.textContent.startsWith("ביטול השינויים"));

test("\"ביטול השינויים\" is disabled with nothing to discard", () => {
  const doc = dom(renderToStaticMarkup(createElement(AdminScreen, { initial: defaults, initialView: "home" }))); // 2026-12-01 P-D7: the button is in the area view
  assert.equal(discardButton(doc)?.disabled, true);
  assert.equal(discardButton(screen())?.disabled, false, "enabled when the category has an unpublished draft");
});

test("\"ביטול השינויים\" confirms in a <dialog>, then calls discardDraft with the key and its version", async () => {
  const calls = [];
  const actions = { ...load(`${ADMIN}/contract.ts`).stubActions, discardDraft: async (key, version) => { calls.push([key, version]); return { ok: true, version: version + 1 }; } };
  await inBrowser(createElement(AdminScreen, { initial: defaults, unpublished: ["home"], versions: { home: 4 }, actions, initialView: "home" }), async (window, act) => {
    await act(async () => discardButton(window.document).click());
    const dialog = window.document.querySelector("dialog");
    assert.ok(dialog.hasAttribute("open"));
    assert.equal(dialog.querySelector("p").textContent, "השינויים שלא פורסמו יימחקו, והתוכן יחזור למה שמופיע עכשיו באתר.");
    const keep = [...dialog.querySelectorAll("button")].find((button) => button.textContent === "השארת השינויים");
    await act(async () => keep.click());
    assert.deepEqual(calls, [], "cancelling discards nothing");
    await act(async () => discardButton(window.document).click());
    const yes = [...dialog.querySelectorAll("button")].find((button) => button.textContent === "ביטול השינויים");
    await act(async () => yes.click());
    assert.deepEqual(calls, [["home", 4]]);
  });
});

test("the chips editor (\"יעדים מובילים בעולם\") is gone; the other place lists stay", () => {
  const doc = panelDocs().find(([name]) => name === "VacationsPanel")[1];
  assert.doesNotMatch(doc.body.textContent, /יעדים מובילים בעולם/);
  assert.match(doc.body.textContent, /אזורים/);
  assert.match(doc.body.textContent, /השראה/);
});

test("the built /admin shell has the header and a real logout form outside <Suspense>", () => {
  const doc = new JSDOM(readFileSync(".next/server/app/admin.html", "utf8")).window.document;
  // updated 2026-12-01 (P-D7): the parallel admin's sticky header: no <h1> (each view has one), "ניהול האתר", "צפייה באתר".
  const header = doc.querySelector("header");
  assert.equal(header?.querySelector("p").textContent, "ניהול האתר");
  assert.equal(header.querySelector("h1"), null);
  assert.ok([...header.querySelectorAll("a")].some((link) => link.textContent.startsWith("צפייה באתר")));
  const logout = [...header.querySelectorAll("form button")].find((button) => button.textContent === "יציאה");
  assert.equal(logout?.type, "submit");
  assert.match(logout.className, /\bmin-h-11\b/, "a 44px target");
  // updated 2026-12-02 (the WordPress-like layout): the side menu and <main> are in the prerendered shell too.
  const nav = doc.querySelector('div[data-collapsed] > nav[aria-label="ניווט ניהול"]');
  assert.deepEqual([...nav.querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")]), [
    ["לוח בקרה", "#dashboard"], ["עמוד הבית", "#home"], ["חופשות בארץ ובעולם", "#vacations"], ["קרוזים", "#cruises"], ["צור קשר", "#contact"],
    ["תמונות", "#images"], ["פרטי העסק", "#business"], ["גרסאות קודמות", "#history"]]);
  for (const a of nav.querySelectorAll("a")) assert.equal(a.getAttribute("aria-label"), a.textContent, "the name survives the icons-only menu");
  assert.deepEqual([...nav.querySelectorAll('[aria-current="page"]')].map((a) => a.textContent), ["לוח בקרה"]);
  assert.equal(nav.closest("main"), null, "the menu is not inside <main>");
  assert.equal(doc.querySelectorAll("main").length, 1);
  assert.ok(doc.querySelector('button[aria-label="תפריט"][aria-controls]'), "the phone menu button");
  assert.ok([...doc.querySelectorAll("button")].some((button) => button.getAttribute("aria-label") === "כיווץ תפריט"));
});

// E4-R1 (EM HIGH 2): the prerendered login has no public chrome (the admin host now redirects, so the browser path is /admin/login too).
test("the built /admin/login has no site header, footer or floating cluster", (t) => {
  const file = ".next/server/app/admin/login.html";
  if (!existsSync(file)) return t.skip("no build");
  const doc = new JSDOM(readFileSync(file, "utf8")).window.document;
  assert.equal(doc.querySelector("footer"), null, "site footer");
  assert.equal(doc.querySelector("header[data-scrolled], a[href='/vacations'], a[href='/cruises']"), null, "site header");
  assert.equal(doc.querySelector("[aria-label='אפשרויות נגישות'], a[href*='wa.me']"), null, "floating cluster");
  // updated 2026-12-01 (P-D9): production renders the Google link, not a password form.
  assert.ok(doc.querySelector("a[href='/admin/login/google']"), "the Google sign-in itself rendered");
  assert.equal(doc.querySelector("input[type='password'], input[type='email']"), null);
});

test("the image drop zone is a keyboard-reachable <button> that opens the file chooser", () => {
  const doc = panelDocs().find(([name]) => name === "ImagesPanel")[1];
  const files = [...doc.querySelectorAll('input[type="file"]')];
  assert.ok(files.length > 0, "the images category lists image fields");
  for (const file of files) {
    const zone = file.parentElement.querySelector("button");
    assert.ok(zone, "a <button> next to the file input");
    assert.notEqual(zone.getAttribute("tabindex"), "-1");
    assert.match(zone.textContent, /(בחירת|החלפת) תמונה/);
    assert.match(zone.textContent, /לגרור/);
  }
  const source = readFileSync(`${ADMIN}/ImageField.tsx`, "utf8");
  const drop = source.indexOf("onDrop={drop}");
  assert.doesNotMatch(source.slice(source.lastIndexOf("<button", drop) + 1, drop), /</, "onDrop sits on the <button>");
});

test("no <div onClick> (or any static element with a handler) in src/components/admin", () => {
  for (const file of readdirSync(ADMIN).filter((name) => name.endsWith(".tsx"))) {
    const source = readFileSync(`${ADMIN}/${file}`, "utf8");
    assert.doesNotMatch(source, /<(div|span|p|li|section|fieldset)\b[^>]*\son(Click|KeyDown|Drop|DragOver)=/s, file);
    assert.doesNotMatch(source, /role="button"/, file);
  }
});

// Latin words allowed on screen: the brand, file formats, and anything that is the owner's own content.
const ALLOWED = new Set(["VACAY", "PNG", "WebP", "JPEG", "HEIC", "WhatsApp"]);
const contentWords = new Set(JSON.stringify(defaults).match(/[A-Za-z][A-Za-z'’-]*/g));
function englishWords(doc) {
  const texts = [];
  const walker = doc.createTreeWalker(doc.body, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement.closest("textarea, script")) texts.push(node.textContent);
  }
  for (const el of doc.querySelectorAll("[aria-label], [alt], [title], [placeholder]")) {
    for (const attr of ["aria-label", "alt", "title", "placeholder"]) if (el.hasAttribute(attr)) texts.push(el.getAttribute(attr));
  }
  return texts.flatMap((text) => text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []).filter((word) => !ALLOWED.has(word) && !contentWords.has(word));
}

test("every visible string is Hebrew (no English UI words)", () => {
  for (const [name, doc] of [...panelDocs(), ["AdminScreen", screen()], ["LoginForm", login()]]) {
    assert.deepEqual([...new Set(englishWords(doc))], [], name);
  }
  const { ERROR_TEXT } = load(`${ADMIN}/contract.ts`);
  for (const [code, text] of Object.entries(ERROR_TEXT)) {
    assert.match(text, /[֐-׿]/, code);
    assert.deepEqual((text.match(/[A-Za-z]+/g) ?? []).filter((word) => !ALLOWED.has(word)), [], code);
  }
});

test("the page loads drafts behind requireAdmin and the stubs have one swap point", () => {
  const page = readFileSync("src/app/admin/page.tsx", "utf8");
  assert.match(page, /requireAdmin\(/);
  assert.match(page, /redirect\("\/admin\/login"\)/);
  assert.match(page, /getDraft\(/);
  assert.doesNotMatch(page, /fixture/);
  const users = readdirSync(ADMIN).filter((file) => /stub(Actions|Login)/.test(readFileSync(`${ADMIN}/${file}`, "utf8")));
  // updated 2026-11-30: the swap is done; the screen uses the E4-09 Server Actions, the stubs stay only in contract.ts.
  assert.deepEqual(users.sort(), ["contract.ts"]);
  assert.match(readFileSync(`${ADMIN}/actions.ts`, "utf8"), /from "@\/app\/admin\/actions"/);
});

// axe in JSDOM on the rendered screen, every category and the login (color contrast needs a real browser: not here).
test("axe finds no WCAG 2.1 A/AA violations in the screen, the five categories and the login", async () => {
  const pages = [["AdminScreen", renderToStaticMarkup(createElement(AdminScreen, { initial: defaults }))], ["AdminScreen home", renderToStaticMarkup(createElement(AdminScreen, { initial: defaults, initialView: "home" }))],
    ...["HomePanel", "VacationsPanel", "CruisesPanel", "ImagesPanel", "BusinessPanel"].map((name) =>
      [name, `<h1>ניהול</h1><h2>קטגוריה</h2>${renderToStaticMarkup(inEditor(createElement(Panels[name])))}`]),
    ["LoginForm", `<h1>כניסה</h1>${renderToStaticMarkup(createElement(LoginForm))}`]];
  for (const [name, html] of pages) {
    const page = new JSDOM(`<!doctype html><html lang="he" dir="rtl"><head><title>t</title></head><body><main>${html}</main></body></html>`,
      { runScripts: "outside-only", virtualConsole: new VirtualConsole() });
    page.window.eval(axe.source);
    const result = await page.window.axe.run(page.window.document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, rules: { "color-contrast": { enabled: false } },
    });
    assert.deepEqual(JSON.parse(JSON.stringify(result.violations.map(({ id, nodes }) => ({ id, html: nodes.slice(0, 2).map((node) => node.html) })))), [], name);
  }
});

// UPL-01 amendment 2026-11-30: a phone JPEG leaves the browser only as the canvas re-encode (WebP), so EXIF/GPS never
// reaches the server. Canvas is a stub here: JSDOM cannot draw; a real browser check is a human gate.
test("a JPEG with EXIF is sent as WebP without the EXIF; an unreadable HEIC gets the Hebrew message", async () => {
  const window = new JSDOM("<!doctype html><html><body></body></html>").window;
  const webp = new Uint8Array([...new TextEncoder().encode("RIFF"), 0, 0, 0, 0, ...new TextEncoder().encode("WEBPVP8 ")]);
  const drawn = [];
  window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage: (image, ...size) => drawn.push([image.src.slice(0, 22), ...size]) });
  window.HTMLCanvasElement.prototype.toBlob = (done, type) => done(new Blob([webp], { type: type === "image/webp" ? "image/webp" : "image/png" }));
  window.HTMLCanvasElement.prototype.toDataURL = () => "data:image/webp;base64,";
  class FakeImage {
    naturalWidth = 3000; naturalHeight = 4000;
    set src(value) { this._src = value; setTimeout(() => (value.startsWith("data:image/jpeg") ? this.onload() : this.onerror())); }
    get src() { return this._src; }
  }
  const globals = { document: window.document, FileReader: window.FileReader, Image: FakeImage };
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    const { prepareImage } = load(`${ADMIN}/image.ts`);
    const exif = new TextEncoder().encode("Exif\0\0GPSLatitude 32.08");
    const jpeg = new window.File([new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, exif.length + 2, ...exif, 0xff, 0xd9])], "IMG_0001.jpg", { type: "image/jpeg" });
    const result = await prepareImage(jpeg);
    assert.equal(result.ok, true);
    assert.equal(result.blob.type, "image/webp");
    const sent = Buffer.from(await result.blob.arrayBuffer()).toString("latin1");
    assert.ok(sent.startsWith("RIFF") && !/Exif|GPS/.test(sent), "the canvas output is sent, with no EXIF");
    assert.deepEqual(drawn[0], ["data:image/jpeg;base64", 0, 0, 1600, 2133], "the decoded photo was redrawn, at most 1600px wide");
    const heic = await prepareImage(new window.File([new Uint8Array([0, 0, 0, 24])], "IMG_0002.HEIC", { type: "" }));
    assert.deepEqual(heic, { ok: false, error: "heic" });
    assert.match(load(`${ADMIN}/contract.ts`).ERROR_TEXT.heic, /^לא הצלחנו לפתוח את התמונה/);
    assert.deepEqual(await prepareImage(new window.File(["<svg/>"], "a.svg", { type: "image/svg+xml" })), { ok: false, error: "type" });
    assert.match(readFileSync(`${ADMIN}/ImageField.tsx`, "utf8"), /accept="image\/jpeg,image\/png,image\/webp"/, "iOS converts HEIC to JPEG on choice");
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
});

// E6 U-F: the admin infrastructure for nested editing (architecture-E6 §3).
const { Drill, useDrill } = load(`${ADMIN}/Drill.tsx`);
const { SelectField, TextListField } = load(`${ADMIN}/Fields.tsx`);
const { ListEditor } = load(`${ADMIN}/ListEditor.tsx`);
const model = load(`${ADMIN}/model.ts`);
const visibleButton = (doc, text) => [...doc.querySelectorAll("button")].find((button) => button.textContent.startsWith(text) && !button.closest("[hidden]"));

/** An editor with real state: `set` updates the data and re-renders; `latest.data` is the data after each render. */
const latest = { data: null };
function Stateful({ initial, children }) {
  const [data, setData] = useState(initial);
  useEffect(() => { latest.data = data; });
  return createElement(EditorContext, { value: { ...editor(), data, set: (path, next) => setData((previous) => model.setAt(previous, path, next)) } }, children);
}

test("Drill: breadcrumb levels with aria-current on the current one; focus moves in and returns on back; Esc closes nothing", async () => {
  function Opener({ label, next, child }) {
    const drill = useDrill();
    return createElement("button", { type: "button", id: `open-${label}`, onClick: () => drill.open(next, () => child ?? createElement("p", null, next)) }, label);
  }
  const tree = createElement(Drill, { label: "סוגי חופשות" },
    createElement(Opener, { label: "עריכת החלון", next: "חופשות סקי", child: createElement(Opener, { label: "עריכת הקבוצה", next: "אוסטריה" }) }));
  await inBrowser(tree, async (window, act) => {
    const doc = window.document;
    const nav = () => doc.querySelector('nav[aria-label="מיקום בעריכה"]');
    assert.equal(nav(), null, "no breadcrumb at the root");
    const press = async (id) => act(async () => { doc.getElementById(id).focus(); doc.getElementById(id).click(); });
    await press("open-עריכת החלון");
    assert.equal(doc.activeElement.tagName, "H3");
    assert.equal(doc.activeElement.textContent, "חופשות סקי", "focus on the new level's heading");
    await press("open-עריכת הקבוצה");
    const crumbs = [...nav().querySelectorAll("ol > li > button")];
    assert.deepEqual(crumbs.map((button) => button.textContent), ["סוגי חופשות", "חופשות סקי", "אוסטריה"]);
    assert.deepEqual(crumbs.map((button) => button.getAttribute("aria-current")), [null, null, "location"]);
    assert.equal(doc.activeElement.textContent, "אוסטריה");
    assert.deepEqual([...doc.querySelectorAll("h3")].filter((h) => !h.closest("[hidden]")).map((h) => h.textContent), ["אוסטריה"], "one visible level");
    doc.activeElement.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(nav().querySelector("[aria-current]").textContent, "אוסטריה", "Esc closes nothing");
    await act(async () => crumbs[1].click());
    assert.equal(doc.activeElement.id, "open-עריכת הקבוצה", "back returns focus to the opener");
    assert.equal(nav().querySelector("[aria-current]").textContent, "חופשות סקי");
    await act(async () => visibleButton(doc, "חזרה").click());
    assert.equal(doc.activeElement.id, "open-עריכת החלון");
    assert.equal(nav(), null);
  });
});

const groupsFixture = () => [
  { id: "france", title: "צרפת", order: 0, visible: true, entries: [{ id: "a", order: 0, visible: true, titleHe: "א" }, { id: "b", order: 1, visible: true, titleHe: "ב" }, { id: "c", order: 2, visible: true, titleHe: "ג" }] },
  { id: "austria", title: "אוסטריה", order: 1, visible: true, entries: [{ id: "d", order: 0, visible: true, titleHe: "ד" }] },
];

test("duplicate (\"שכפול\"): new ids at every depth, right after the source, hidden from the site (E6-D3)", async () => {
  const initial = { list: groupsFixture() };
  const tree = createElement(Stateful, { initial }, createElement(ListEditor, {
    path: ["list"], heading: "קבוצות", addLabel: "הוספת קבוצה", noun: "קבוצה", title: (item) => item.title, fields: () => null,
    make: () => ({ id: model.newId("group"), title: "", order: 0, visible: true, entries: [] }),
  }));
  await inBrowser(tree, async (window, act) => {
    await act(async () => visibleButton(window.document, "שכפול").click());
    const list = latest.data.list;
    assert.deepEqual(list.map((group) => group.title), ["צרפת", "צרפת", "אוסטריה"]);
    assert.deepEqual(list.map((group) => group.order), [0, 1, 2]);
    const [source, copy] = list;
    assert.equal(copy.visible, false);
    assert.notEqual(copy.id, source.id);
    assert.match(copy.id, /^[a-z0-9-]{1,60}$/);
    const ids = (group) => group.entries.map((entry) => entry.id);
    assert.equal(new Set([...ids(source), ...ids(copy)]).size, 6, "every nested id is new");
    assert.ok(ids(copy).every((id) => /^[a-z0-9-]{1,60}$/.test(id)));
    assert.deepEqual(copy.entries.map((entry) => entry.titleHe), ["א", "ב", "ג"]);
    assert.deepEqual(initial.list, groupsFixture(), "the source data is untouched");
    assert.match(window.document.querySelector("[aria-live]").textContent, /עותק מוסתר/);
  });
});

test("moveBetween keeps the order, appends to the target and does not mutate its input", () => {
  const groups = groupsFixture();
  const moved = model.moveBetween(groups, "entries", 0, 1, 1);
  assert.deepEqual(moved[0].entries.map((entry) => [entry.id, entry.order]), [["a", 0], ["c", 1]]);
  assert.deepEqual(moved[1].entries.map((entry) => [entry.id, entry.order]), [["d", 0], ["b", 1]]);
  assert.deepEqual(groups, groupsFixture(), "input untouched");
  assert.deepEqual(model.moveBetween(groups, "entries", 0, 9, 1), groups, "index out of range: unchanged");
  assert.deepEqual(model.moveBetween(groups, "entries", 0, 0, 0), groups, "same group: unchanged");
});

test("SelectField is a labelled <select>, >=44px, with its error via aria-describedby", () => {
  const render = (issues) => dom(renderToStaticMarkup(createElement(EditorContext, { value: { ...editor(issues), data: { x: { group: "austria" } } } },
    createElement(SelectField, { path: ["x", "group"], label: "הקבוצה", options: [{ value: "france", label: "צרפת" }, { value: "austria", label: "אוסטריה" }] }))));
  const doc = render(new Map([["x.group", ["בחרו קבוצה."]]]));
  const field = doc.querySelector("select");
  assert.equal(doc.querySelector(`label[for="${field.id}"]`)?.textContent, "הקבוצה");
  assert.equal(field.querySelector("option[selected]")?.textContent, "אוסטריה");
  assert.match(field.className, /\bmin-h-11\b/);
  assert.equal(field.getAttribute("aria-invalid"), "true");
  assert.equal(doc.getElementById(field.getAttribute("aria-describedby"))?.textContent, "בחרו קבוצה.");
  assert.equal(render(new Map()).querySelector("select").hasAttribute("aria-invalid"), false);
});

test("TextListField reorders with up/down buttons labelled by index; focus follows the moved item", async () => {
  const tree = createElement(Stateful, { initial: { points: ["ראשון", "שני", "שלישי"] } },
    createElement(TextListField, { path: ["points"], label: "נקודות", noun: "נקודה" }));
  await inBrowser(tree, async (window, act) => {
    const doc = window.document;
    const ups = [...doc.querySelectorAll("button")].filter((button) => button.textContent.startsWith("למעלה"));
    assert.deepEqual(ups.map((button) => button.textContent), ["למעלה: נקודה 1", "למעלה: נקודה 2", "למעלה: נקודה 3"]);
    assert.equal(ups[0].disabled, true);
    await act(async () => ups[2].click());
    assert.deepEqual(latest.data.points, ["ראשון", "שלישי", "שני"]);
    assert.equal(doc.activeElement.textContent, "למעלה: נקודה 2", "focus follows the moved item");
    await act(async () => visibleButton(doc, "למטה: נקודה 1").click());
    assert.deepEqual(latest.data.points, ["שלישי", "ראשון", "שני"]);
    assert.match(doc.querySelector("[aria-live]").textContent, /עברה למקום 2 מתוך 3/);
  });
});
