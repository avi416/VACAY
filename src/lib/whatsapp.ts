// Builds the WhatsApp hand-off for the contact form (handoff-dev §2.3/2,4; baseline WA-01..WA-03).
import { waMe, whatsappNumber } from "@/content/site";
import { contactFields, whatsappGreeting } from "@/content/contact-fields";
import type { ContactValues } from "./contact-validation";

/** Opening line of every form message (DQ4 default template). */
export const WHATSAPP_GREETING = whatsappGreeting;

/** Field order of the form table in handoff-dev §2.3. */
export const FIELD_ORDER = ["name", "phone", "email", "type", "topic", "passengers", "party", "when", "flex", "notes", "port", "cabin"] as const;

// C0 controls except "\n", DEL, C1 (incl. NEL), invisible marks (ZWSP, LRM, RLM, ALM, WJ) and bidi
// embedding/override/isolate controls (WA-03). U+200D (ZWJ) stays: emoji sequences need it.
const UNSAFE_CHARS = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u2060\u202A-\u202E\u2066-\u2069]/g;
// A surrogate pair is kept; a lone surrogate is dropped, so encodeURIComponent never throws.
const SURROGATES = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g;

/** Well-formed, NFC, unsafe characters stripped, trimmed. Multi-line only where the field is a textarea. */
export function normalizeText(value: string, multiline = false): string {
  const clean = value
    .replace(SURROGATES, (match) => (match.length === 2 ? match : ""))
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\v\f]/g, " ")
    .replace(UNSAFE_CHARS, "");
  // Single-line fields collapse whitespace so no value can forge an extra "label: value" line.
  return (multiline ? clean : clean.replace(/\s+/g, " ")).trim();
}

export function isCruiseType(type: string): boolean {
  return type.startsWith("קרוז");
}

/** Opening line + one "messageLabel: value" line per filled field (an empty select is skipped); port/cabin only for cruise types. */
export function buildWhatsappMessage(values: ContactValues, greeting = WHATSAPP_GREETING): string {
  const cruise = isCruiseType(normalizeText(values.type));
  const lines = FIELD_ORDER.flatMap((key) => {
    if ((key === "port" || key === "cabin") && !cruise) return [];
    const value = normalizeText(values[key], key === "notes");
    return value ? [`${contactFields[key].messageLabel}: ${value}`] : [];
  });
  return [greeting, ...lines].join("\n");
}

/** Fixed base URL + the whole message encoded once (WA-01, WA-02). `number`: the published settings number (schema-checked digits). */
export function buildWhatsappUrl(message: string, number = whatsappNumber): string {
  return waMe(number, message);
}
