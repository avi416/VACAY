import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { JSDOM, VirtualConsole } from "jsdom";
import axe from "axe-core";
import { act, createElement } from "react";
// react-dom/client is imported after the jsdom globals exist: it checks for a DOM once, at load, to enable onChange.
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import createLoader from "./load-source.cjs";

const FIELDS = ["name", "phone", "email", "type", "topic", "passengers", "party", "when", "flex", "notes", "port", "cabin"];
const nextLink = { __esModule: true, default: ({ href, children, ...props }) => createElement("a", { href, ...props }, children) };

/** Mounts ContactForm in jsdom; `window.location.assign`, `fetch` and XHR are spies. */
async function mount(query = "") {
  const dom = new JSDOM('<!doctype html><html lang="he" dir="rtl"><head><title>צור קשר</title></head><body><main><div id="root"></div></main></body></html>',
    { url: `https://vacay.example/contact${query}`, runScripts: "outside-only", virtualConsole: new VirtualConsole() });
  const assigned = [];
  const location = { assign: (url) => assigned.push(url), href: dom.window.location.href };
  const win = new Proxy(dom.window, { get: (target, key) => {
    if (key === "location") return location;
    const value = Reflect.get(target, key);
    return typeof value === "function" && typeof key === "string" && !/^[A-Z]/.test(key) ? value.bind(target) : value;
  } });
  const keys = ["window", "document", "fetch", "XMLHttpRequest", "IS_REACT_ACT_ENVIRONMENT"];
  const saved = Object.fromEntries(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const network = [];
  Object.assign(globalThis, { window: win, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true,
    fetch: (...args) => { network.push(args); throw new Error("no fetch"); }, XMLHttpRequest: class { constructor() { network.push("xhr"); } } });
  const searchParams = new URLSearchParams(query); // stable, like the real hook
  const load = createLoader({ "next/link": nextLink, "next/navigation": { useSearchParams: () => searchParams } });
  const { ContactForm } = load("src/components/contact/ContactForm.tsx");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(dom.window.document.getElementById("root"));
  await act(async () => root.render(createElement(ContactForm)));
  const doc = dom.window.document;
  const field = (name) => doc.querySelector(`[name="${name}"]`);
  const setValue = async (name, value) => {
    const element = field(name);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value").set.call(element, value);
    await act(async () => element.dispatchEvent(new dom.window.Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true })));
  };
  const submit = () => act(async () => doc.querySelector("form").dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true })));
  const close = async () => {
    await act(async () => root.unmount()); dom.window.close();
    for (const [key, descriptor] of Object.entries(saved)) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; }
  };
  return { dom, doc, field, setValue, submit, close, assigned, network };
}

const fillRequired = async (form) => {
  await form.setValue("name", "דנה כהן");
  await form.setValue("phone", "050-668-4262");
  await form.setValue("passengers", "2");
};

test("TC-E1-401 the static form: 10 visible fields with labels, required marks, noValidate, method post, submit disabled before hydration", () => {
  const { ContactForm } = createLoader({ "next/link": nextLink, "next/navigation": { useSearchParams: () => new URLSearchParams() } })("src/components/contact/ContactForm.tsx");
  const dom = new JSDOM(renderToStaticMarkup(createElement(ContactForm)));
  try {
    const doc = dom.window.document;
    const form = doc.querySelector("form");
    assert.ok(form.noValidate);
    assert.equal(form.getAttribute("method"), "post");
    assert.equal(form.getAttribute("action"), null, "no form action: CSP form-action 'self' (WA-07)");
    assert.ok(doc.querySelector('button[type="submit"]').disabled, "QA-Q8: disabled until hydration");
    const names = [...form.querySelectorAll("input, select, textarea")].map((element) => element.name);
    assert.deepEqual(names, FIELDS.filter((name) => name !== "port" && name !== "cabin"));
    for (const name of names) {
      const element = form.querySelector(`[name="${name}"]`);
      assert.ok(element.id && doc.querySelector(`label[for="${element.id}"]`), `${name} has a label`);
    }
    for (const name of ["name", "phone"]) assert.ok(form.querySelector(`[name="${name}"]`).required, name);
    assert.equal(form.querySelector(`[name="passengers"]`).required, false, "CNT-6: passengers is optional");
    assert.ok(!doc.querySelector(`label[for="${form.querySelector(`[name="passengers"]`).id}"]`).textContent.includes("*"), "CNT-6: no asterisk");
    // CNT-3: each select starts on its neutral option, value "" and not disabled.
    for (const [name, text] of [["type", "בחרו סוג חופשה"], ["flex", "בחרו אפשרות"]]) {
      const first = form.querySelector(`[name="${name}"]`).options[0];
      assert.deepEqual([first.value, first.textContent, first.disabled, form.querySelector(`[name="${name}"]`).value], ["", text, false, ""], name);
    }
    assert.equal(form.querySelector("[aria-required]"), null, "required alone, no duplicate aria-required (EM U7b L5)");
    const phone = form.querySelector('[name="phone"]');
    assert.deepEqual([phone.type, phone.getAttribute("inputmode"), phone.dir, phone.autocomplete, phone.maxLength], ["tel", "tel", "ltr", "tel", 23]);
    assert.equal(form.querySelector('[name="name"]').autocomplete, "name");
    assert.equal(form.querySelector('[name="email"]').autocomplete, "email");
    assert.equal(form.querySelector('[name="passengers"]').getAttribute("inputmode"), "numeric");
    assert.deepEqual(["name", "email", "topic", "party", "when", "notes"].map((name) => form.querySelector(`[name="${name}"]`).maxLength), [90, 120, 160, 120, 80, 500]);
    // appsec U7b LOW 1: free-text fields are not offered to browser autofill.
    assert.deepEqual(["topic", "party", "when", "notes"].map((name) => form.querySelector(`[name="${name}"]`).getAttribute("autocomplete")), ["off", "off", "off", "off"]);
    // U7b-1: the long notice and the privacy link come from content/contact.ts; the short demo note is gone.
    const { contactFormCopy, inquiry } = createLoader()("src/content/contact.ts");
    assert.equal(inquiry.note, undefined);
    // CNT-1: both approved lines, between the last field and the submit button, described by the button; Latin names isolated.
    const notice = doc.getElementById(doc.querySelector('button[type="submit"]').getAttribute("aria-describedby"));
    assert.deepEqual([...notice.querySelectorAll("p")].map((p) => p.textContent), [contactFormCopy.notice[0], `${contactFormCopy.notice[1]} ${contactFormCopy.privacy.label}`]);
    assert.ok(notice.compareDocumentPosition(doc.querySelector('button[type="submit"]')) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING, "notice above the button");
    assert.ok(notice.compareDocumentPosition(form.querySelector("textarea")) & dom.window.Node.DOCUMENT_POSITION_PRECEDING, "notice below the last field");
    assert.deepEqual([...notice.querySelectorAll("bdi")].map((bdi) => bdi.textContent), ["VACAY", "WhatsApp", "Meta", "WhatsApp"]);
    assert.ok(notice.querySelector(`a[href="${contactFormCopy.privacy.href}"]`), "the privacy link follows the notice");
    assert.ok(form.textContent.includes(contactFormCopy.notesHint));
    assert.equal(form.querySelector(`a[href="${contactFormCopy.privacy.href}"]`).textContent, contactFormCopy.privacy.label);
    assert.equal(contactFormCopy.privacy.href, "/legal#privacy-policy");
    assert.match(form.innerHTML, /<noscript>/);
    assert.equal(form.querySelector("[onclick]"), null);
  } finally { dom.window.close(); }
});

test("TC-E1-402 port and cabin appear only for cruise types and never reach the message otherwise", async () => {
  const form = await mount();
  try {
    assert.equal(form.field("port"), null);
    await form.setValue("type", "קרוז");
    assert.ok(form.field("port") && form.field("cabin"));
    assert.equal(form.field("port").maxLength, 80);
    assert.equal(form.field("port").getAttribute("autocomplete"), "off");
    await form.setValue("port", "ברצלונה");
    await form.setValue("type", "חופשה בחו״ל");
    assert.equal(form.field("port"), null);
    await fillRequired(form);
    await form.submit();
    assert.equal(form.assigned.length, 1);
    assert.doesNotMatch(decodeURIComponent(form.assigned[0]), /ברצלונה|חדר מועדף|העדפה לחדר/);
  } finally { await form.close(); }
});

test("TC-E1-406 TC-E1-409 an empty submit shows Hebrew errors, aria links, one alert summary and focuses the first invalid field", async () => {
  const form = await mount();
  try {
    await form.submit();
    assert.equal(form.assigned.length, 0);
    for (const name of ["name", "phone"]) {
      const element = form.field(name);
      assert.equal(element.getAttribute("aria-invalid"), "true", name);
      const message = form.doc.getElementById(element.getAttribute("aria-describedby"));
      assert.match(message.textContent, /[א-ת]/, `${name} error in Hebrew`);
    }
    assert.equal(form.doc.activeElement, form.field("name"));
    const alerts = form.doc.querySelectorAll('[role="alert"]');
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].querySelectorAll("li").length, 2);
    await form.setValue("name", "דנה כהן");
    assert.equal(form.field("name").getAttribute("aria-invalid"), null, "fixing a field clears its error");
    assert.equal(form.doc.querySelector('[role="alert"]').querySelectorAll("li").length, 1);
  } finally { await form.close(); }
});

test("TC-E1-410 TC-E1-417 TC-E1-418 a valid submit navigates once to wa.me, without network, and shows the status and fallback link", async () => {
  const form = await mount();
  try {
    await fillRequired(form);
    await form.submit();
    await form.submit();
    assert.equal(form.assigned.length, 1, "locked: one navigation");
    const url = new URL(form.assigned[0]);
    assert.ok(form.assigned[0].startsWith("https://wa.me/972506684262?text="));
    assert.match(url.searchParams.get("text"), /שם: דנה כהן\nטלפון: 050-668-4262/, "CNT-3 message labels");
    assert.doesNotMatch(url.searchParams.get("text"), /סוג החופשה|גמישות בתאריכים/, "CNT-3: untouched selects stay out of the message");
    assert.deepEqual(form.network, []);
    assert.equal(form.dom.window.location.href, "https://vacay.example/contact", "the site URL is unchanged (WA-08)");
    assert.equal(form.dom.window.history.length, 1);
    const status = form.doc.querySelector('[role="status"]');
    // CNT-2: the button keeps the short label; the status says the message is not sent yet; the link text is descriptive.
    const { contactFormCopy } = createLoader()("src/content/contact.ts");
    assert.equal(form.doc.querySelector('button[type="submit"]').textContent, contactFormCopy.opening);
    assert.deepEqual([...status.querySelectorAll("p")].map((p) => p.textContent),
      [contactFormCopy.status, `${contactFormCopy.fallback.lead} ${contactFormCopy.fallback.link}`]);
    const fallback = status.querySelector("a");
    assert.equal(fallback.textContent, contactFormCopy.fallback.link, "the question mark is outside the link");
    assert.equal(fallback.href, form.assigned[0]);
    assert.equal(fallback.rel, "noopener noreferrer");
    assert.ok(form.doc.querySelector('button[type="submit"]').disabled);
  } finally { await form.close(); }
});

test("TC-E1-419 the lock is released on pageshow, and after 4 seconds at the latest", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const form = await mount();
  const button = () => form.doc.querySelector('button[type="submit"]');
  try {
    await fillRequired(form);
    await form.submit();
    assert.ok(button().disabled);
    await act(async () => form.dom.window.dispatchEvent(new form.dom.window.Event("pageshow")));
    assert.equal(button().disabled, false);
    await form.submit();
    assert.ok(button().disabled);
    await act(async () => mock.timers.tick(3999));
    assert.ok(button().disabled);
    await act(async () => mock.timers.tick(1));
    assert.equal(button().disabled, false);
    assert.ok(form.doc.querySelector('[role="status"] a'), "the fallback link stays");
    assert.match(form.doc.querySelector('[role="status"]').textContent, /ההודעה מוכנה/, "CNT-2: the status stays after the lock ends");
    assert.equal(form.assigned.length, 2);
  } finally { await form.close(); mock.timers.reset(); }
});

test("TC-E1-403 TC-E1-404 TC-E1-405 the query prefills type and topic as text only", async () => {
  const form = await mount(`?type=${encodeURIComponent("קרוז")}&topic=${encodeURIComponent("<img src=x onerror=alert(1)>")}&name=evil`);
  try {
    assert.equal(form.field("type").value, "קרוז");
    assert.equal(form.field("topic").value, "<img src=x onerror=alert(1)>");
    assert.equal(form.doc.querySelector("img"), null);
    assert.equal(form.field("name").value, "", "only type and topic are read (WA-08)");
    assert.ok(form.field("port"), "cruise fields appear for a cruise prefill");
  } finally { await form.close(); }
  const other = await mount("?type=%3Cscript%3E&topic=" + "א".repeat(500));
  try {
    assert.equal(other.field("type").value, "", "an unknown ?type= leaves the neutral option");
    assert.equal(other.field("topic").value.length, 160);
    assert.equal(other.doc.querySelector("script"), null);
  } finally { await other.close(); }
});

test("EM U7b L3 the phone field drops invalid characters without moving the caret to the end", async () => {
  const form = await mount();
  try {
    const phone = form.field("phone");
    await form.setValue("phone", "050-6684262");
    // Paste "ab" after "050-": the caret sits after the pasted text, before "6684262".
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(phone), "value").set.call(phone, "050-ab6684262");
    phone.setSelectionRange(6, 6);
    await act(async () => phone.dispatchEvent(new form.dom.window.Event("input", { bubbles: true })));
    assert.equal(phone.value, "050-6684262");
    assert.deepEqual([phone.selectionStart, phone.selectionEnd], [4, 4]);
  } finally { await form.close(); }
});

test("TC-E1-401 axe-core: no WCAG A/AA violations in the empty form and with errors shown", async () => {
  const form = await mount();
  const audit = async () => {
    const result = await form.dom.window.axe.run(form.doc, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, rules: { "color-contrast": { enabled: false } } });
    assert.equal(result.violations.length, 0, JSON.stringify(result.violations.map(({ id, nodes }) => ({ id, elements: nodes.map((node) => node.html) }))));
  };
  try {
    form.dom.window.eval(axe.source);
    await audit();
    await form.setValue("type", "קרוז");
    await form.submit();
    await audit();
  } finally { await form.close(); }
});

// design-spec v2.2 M8: one height for every single-line field (no fluid block padding that outgrows the floor),
// a 9rem textarea, the media radius, and the contact layout as a container that splits at 60rem (60em at 1rem).
test("M8: one field height, a 9rem textarea and the media radius", () => {
  const { ContactForm } = createLoader({ "next/link": nextLink, "next/navigation": { useSearchParams: () => new URLSearchParams() } })("src/components/contact/ContactForm.tsx");
  const dom = new JSDOM(renderToStaticMarkup(createElement(ContactForm)));
  try {
    const controls = [...dom.window.document.querySelectorAll("input, select, textarea")];
    for (const element of controls) {
      const classes = element.className.split(/\s+/);
      assert.ok(classes.includes("rounded-media"), `${element.name}: field radius = --radius-media`);
      if (element.tagName === "TEXTAREA") {
        assert.ok(classes.includes("min-h-[9rem]"), "textarea min-block-size 9rem");
        continue;
      }
      assert.ok(classes.includes("min-h-[max(44px,3.25rem)]"), `${element.name}: the one field height`);
      assert.deepEqual(classes.filter((c) => /^py-/.test(c)), ["py-0"], `${element.name}: no block padding that adds height`);
    }
    assert.equal(controls.filter((element) => element.tagName === "TEXTAREA").length, 1);
  } finally { dom.window.close(); }
  // Owner 2026-11-30: the page layout is the framed hero now (tests/contact-hero.test.mjs).
});

// Owner (cubes unit 4): forms are built from form, fieldset, legend, label and input; no clickable div.
test("owner: one form, the fields grouped in fieldsets with legends, every field with a linked label, no clickable div", async () => {
  const form = await mount();
  try {
    await form.setValue("type", "קרוז"); // port and cabin join the trip group
    const { doc } = form;
    assert.equal(doc.querySelectorAll("form").length, 1);
    const sets = [...doc.querySelectorAll("form fieldset")];
    assert.ok(sets.length >= 2, "at least two fieldsets");
    for (const set of sets) {
      assert.equal(set.firstElementChild?.tagName, "LEGEND", "the legend is the fieldset's first child");
      assert.ok(set.firstElementChild.textContent.trim(), "a legend with text");
    }
    const groupOf = (name) => form.field(name).closest("fieldset")?.querySelector("legend")?.textContent;
    assert.deepEqual(["name", "phone", "email"].map(groupOf), Array(3).fill("פרטי קשר"));
    assert.deepEqual(["type", "topic", "passengers", "party", "when", "flex", "port", "cabin", "notes"].map(groupOf), Array(9).fill("פרטי הנסיעה"));
    for (const element of doc.querySelectorAll("form input, form select, form textarea")) {
      const labels = doc.querySelectorAll(`label[for="${element.id}"]`);
      assert.equal(labels.length, 1, `${element.name}: one linked label`);
      assert.ok(labels[0].textContent.trim(), `${element.name}: label text`);
    }
    assert.deepEqual([form.field("name").type, form.field("phone").type, form.field("email").type], ["text", "tel", "email"]);
    assert.deepEqual([form.field("phone").getAttribute("inputmode"), form.field("email").getAttribute("inputmode")], ["tel", "email"]);
    assert.equal(doc.querySelector('form input[type="submit"]'), null, "a <button type=submit>, not an input");
    assert.equal(doc.querySelectorAll('form button[type="submit"]').length, 1);
    assert.doesNotMatch(readFileSync("src/components/contact/ContactForm.tsx", "utf8"), /<div[^>]*onClick|role="button"/);
  } finally { await form.close(); }
});

test("every input and textarea has a non-empty placeholder", async () => {
  const form = await mount();
  try {
    await form.setValue("type", "קרוז"); // port joins the form
    for (const element of form.doc.querySelectorAll("form input, form textarea")) {
      assert.ok(element.getAttribute("placeholder")?.trim(), `${element.name}: placeholder`);
    }
    assert.equal(form.field("phone").placeholder, "050-1234567");
  } finally { await form.close(); }
});

for (const [name, value] of [["name", " "], ["phone", "12345"], ["email", "invalid@"]]) {
  test(`an invalid ${name} shows its error, sets aria-invalid with aria-describedby and does not open WhatsApp`, async () => {
    const form = await mount();
    try {
      await fillRequired(form);
      await form.setValue(name, value);
      await form.submit();
      const element = form.field(name);
      assert.equal(element.getAttribute("aria-invalid"), "true");
      const message = form.doc.getElementById(element.getAttribute("aria-describedby"));
      assert.match(message?.textContent ?? "", /[א-ת]/, "a Hebrew message");
      assert.equal(form.doc.querySelectorAll("[aria-invalid]").length, 1, "only this field");
      assert.deepEqual(form.assigned, []);
      assert.deepEqual(form.network, []);
    } finally { await form.close(); }
  });
}

for (const phone of ["050-668-4262", "+44 20 7946 0958"]) {
  test(`a valid form with phone ${phone} opens WhatsApp once with the number in the message`, async () => {
    const form = await mount();
    try {
      await fillRequired(form);
      await form.setValue("phone", phone);
      await form.submit();
      assert.equal(form.doc.querySelector("[aria-invalid]"), null);
      assert.equal(form.assigned.length, 1);
      assert.ok(form.assigned[0].startsWith("https://wa.me/972506684262?text="));
      assert.ok(new URL(form.assigned[0]).searchParams.get("text").includes(`טלפון: ${phone}`));
    } finally { await form.close(); }
  });
}
