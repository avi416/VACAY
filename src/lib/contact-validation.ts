// Contact form rules (handoff-dev §2.3, decisions QA-Q2b/c, QA-Q3, baseline WA-04/05/08). Plain TypeScript, no schema library.
import { contactFields } from "@/content/contact-fields";
import { contactTypes, type ContactType } from "@/content/shared";
import { buildWhatsappMessage, buildWhatsappUrl, isCruiseType, normalizeText } from "./whatsapp";

export const MIN_NAME = 2;
export const MAX_NAME = 90;
export const MAX_PHONE = 23;
export const MAX_PASSENGERS = 50;
export const MAX_TOPIC = 160;
export const MAX_NOTES = 500;
/** Encoded WhatsApp URL budget (WA-04, QA-Q2c): Hebrew encodes to 6 characters each. */
export const MAX_URL_LENGTH = 8000;
// Not fixed by QA-Q2: the recommended limits of baseline WA-04.
export const MAX_EMAIL = 120;
export const MAX_PARTY = 120;
export const MAX_WHEN = 80;
export const MAX_PORT = 80;

/** handoff-dev §2.3; at most 23 characters, which is MAX_PHONE. */
export const PHONE_PATTERN = /^[+]?[0-9][0-9 \-]{5,20}[0-9]$/;
/** Owner 2026-11-30: an Israeli number once spaces and dashes are dropped: 0 or +972, then a landline (2,3,4,8,9 + 7
    digits) or a mobile / VoIP number (5x or 7x + 7 digits). */
export const IL_PHONE_PATTERN = /^(?:0|\+972|00972)(?:[23489]|[57][0-9])[0-9]{7}$/;
/** Owner 2026-11-30: a number abroad, "+" or "00" then 8-15 digits (E.164 caps the whole number at 15); +972 must pass
    the Israeli rule. */
export const INTL_PHONE_PATTERN = /^(?:\+|00)(?!972)[1-9][0-9]{7,14}$/;
const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;

/** Raw form values, as the inputs hold them. */
export type ContactValues = {
  name: string;
  phone: string;
  email: string;
  type: string;
  topic: string;
  passengers: string;
  party: string;
  when: string;
  flex: string;
  notes: string;
  port: string;
  cabin: string;
};
/** `maxLength` per text field for the form UI (U7b); the same limits validation enforces. */
export const fieldMaxLength = {
  name: MAX_NAME, phone: MAX_PHONE, email: MAX_EMAIL, topic: MAX_TOPIC, party: MAX_PARTY, when: MAX_WHEN, notes: MAX_NOTES, port: MAX_PORT,
} as const satisfies Partial<Record<keyof ContactValues, number>>;

export type ContactErrors = Partial<Record<keyof ContactValues, string>>;

const tooLong = (max: number) => `אפשר לכתוב עד ${max.toLocaleString("he-IL")} תווים.`;
const fromList = "נא לבחור מהרשימה.";
/** "" is the neutral first option of every select (CNT-3): valid, and never in the message. */
const inList = (value: string, list: readonly string[]) => !value || list.includes(value);

/** Per-field Hebrew errors; an empty object means the form may be sent. */
export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  const text = (key: keyof ContactValues) => normalizeText(values[key], key === "notes");

  const name = text("name");
  if (name.length < MIN_NAME || name.length > MAX_NAME) errors.name = `נא לכתוב שם מלא באורך ${MIN_NAME}–${MAX_NAME} תווים.`;

  const phone = text("phone");
  const digits = phone.replace(/[ ()-]/g, "");
  if (!PHONE_PATTERN.test(phone.replace(/[()]/g, "")) || !(IL_PHONE_PATTERN.test(digits) || INTL_PHONE_PATTERN.test(digits))) {
    errors.phone = "נא להזין מספר טלפון תקין (ישראלי או בינלאומי עם +)";
  }

  const email = text("email");
  if (email.length > MAX_EMAIL) errors.email = tooLong(MAX_EMAIL);
  else if (email && (!EMAIL_PATTERN.test(email) || email.startsWith(".") || email.includes("..") || email.includes(".@"))) errors.email = "כתובת הדוא״ל לא נראית תקינה.";

  const type = text("type");
  if (!inList(type, contactTypes)) errors.type = fromList;

  if (text("topic").length > MAX_TOPIC) errors.topic = tooLong(MAX_TOPIC);

  // CNT-6: optional, checked only when filled. Raw value on purpose: " 5 ", "2.5", "1e2" and "-3" are all rejected.
  const passengers = values.passengers;
  if (passengers && (!/^[0-9]{1,2}$/.test(passengers) || Number(passengers) < 1 || Number(passengers) > MAX_PASSENGERS)) {
    errors.passengers = `נא לכתוב מספר נוסעים בין 1 ל־${MAX_PASSENGERS}.`;
  }

  if (text("party").length > MAX_PARTY) errors.party = tooLong(MAX_PARTY);
  if (text("when").length > MAX_WHEN) errors.when = tooLong(MAX_WHEN);
  if (!inList(text("flex"), contactFields.flex.options)) errors.flex = fromList;
  if (text("notes").length > MAX_NOTES) errors.notes = tooLong(MAX_NOTES);

  // Cruise-only fields are hidden otherwise and never reach the message.
  if (isCruiseType(type)) {
    if (text("port").length > MAX_PORT) errors.port = tooLong(MAX_PORT);
    if (!inList(text("cabin"), contactFields.cabin.options)) errors.cabin = fromList;
  }

  // QA-Q2c/QA-Q3: block, never truncate; notes is the field the user can shorten.
  if (!Object.keys(errors).length && buildWhatsappUrl(buildWhatsappMessage(values)).length > MAX_URL_LENGTH) {
    errors.notes = "ההודעה ארוכה מדי. קצרו את הבקשות המיוחדות";
  }
  return errors;
}

export type ContactPrefill = { type?: ContactType; topic?: string };

/** `?type=` only from the allowlist, `?topic=` as one line of up to MAX_TOPIC; every other parameter is ignored (WA-08). */
export function parsePrefill(searchParams: { get(name: string): string | null }): ContactPrefill {
  const prefill: ContactPrefill = {};
  const type = searchParams.get("type");
  const allowed = contactTypes.find((option) => option === type);
  if (allowed) prefill.type = allowed;
  // shortcut: cut by UTF-16 code units, so a ZWJ emoji sequence at the edge may lose its tail (cosmetic); use Intl.Segmenter if it matters.
  let topic = normalizeText(searchParams.get("topic") ?? "").slice(0, MAX_TOPIC);
  if (/[\uD800-\uDBFF]$/.test(topic)) topic = topic.slice(0, -1); // never leave half a surrogate pair
  topic = topic.trim();
  if (topic) prefill.topic = topic;
  return prefill;
}
