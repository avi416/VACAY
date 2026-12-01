// E4-R1c: the admin copy rulings (design-lead (b), content reviewer) and the login `unavailable` message.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const ADMIN = "src/components/admin";
const router = { push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} };
const load = createLoader({ "next/navigation": { useRouter: () => router, usePathname: () => "/admin" }, "server-only": {} });
const { ERROR_TEXT } = load(`${ADMIN}/contract.ts`);
const { LoginForm } = load(`${ADMIN}/LoginForm.tsx`);

test("design-lead ruling (b): the exact replacements in contract.ts", () => {
  assert.equal(ERROR_TEXT.heic, "לא הצלחנו לפתוח את התמונה הזאת במחשב הזה. אפשר להעלות אותה ישירות מהטלפון, מתוך ״תמונות״, או לבחור תמונה אחרת.");
  assert.match(ERROR_TEXT.conflict, /צריך לרענן את העמוד/);
  assert.match(ERROR_TEXT.forbidden_origin, /רעננו את העמוד/);
  assert.match(ERROR_TEXT.unavailable, /^הפעולה לא הצליחה כרגע\. נסו שוב בעוד כמה דקות\./);
  for (const text of Object.values(ERROR_TEXT)) assert.doesNotMatch(text, /HEIC|JPEG|WebP|לטעון|טענו/);
});

test("content reviewer: replacing a photo says it shows after save AND publish", () => {
  const source = readFileSync(`${ADMIN}/ImageField.tsx`, "utf8");
  assert.match(source, /היא תופיע באתר אחרי \\"שמירה בלי לפרסם\\" ו\\"פרסום באתר\\"/);
  assert.doesNotMatch(source, /אחרי שמירה\./);
});

test("login: a temporary server failure (`unavailable`) shows its own message in the alert", async () => {
  const window = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { pretendToBeVisual: true }).window;
  const globals = { window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, FormData: window.FormData, IS_REACT_ACT_ENVIRONMENT: true };
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const root = createRoot(window.document.getElementById("root"));
    await act(async () => root.render(createElement(LoginForm, { action: async () => ({ error: "unavailable" }) })));
    window.document.querySelector('input[type="email"]').value = "owner@example.com";
    window.document.querySelector('input[type="password"]').value = "secret";
    await act(async () => window.document.querySelector("form").requestSubmit());
    assert.equal(window.document.querySelector('[role="alert"]').textContent, "אי אפשר להיכנס כרגע בגלל תקלה זמנית. נסו שוב בעוד כמה דקות.");
    await act(async () => root.unmount());
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
});
