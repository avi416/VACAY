import type { ContentMap } from "@/lib/content/types";
import { whatsappGreeting } from "./contact-fields";

export type NavLink = { label: string; href: string };

/** The default number; the site uses the published settings (`getPublished("settings").whatsapp`, schema-checked digits). */
export const whatsappNumber = "972506684262";

// Owner 2026-11-30: the site must deploy with no env vars until the domain exists. Order: the explicit domain,
// then Vercel's own production host (a system variable Vercel sets itself), then a reserved placeholder (RFC 2606).
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : undefined);

export const site = {
  name: "VACAY",
  url: (siteUrl || "https://vacay.example").replace(/\/+$/, ""),
  description: "חופשות בעולם וקרוזים בהתאמה אישית: תכנון המסלול, הטיסות, הלינה וההפלגה עם ליווי אישי.",
  slogan: "חופשות וקרוזים בהתאמה אישית",
  phone: phoneLinks(whatsappNumber, "050-668-4262"),
} as const;

/** The WhatsApp part of the published settings that every link builder takes. */
export type WhatsappSettings = Pick<ContentMap["settings"], "whatsapp" | "whatsappGreeting">;
export const whatsappDefaults: WhatsappSettings = { whatsapp: whatsappNumber, whatsappGreeting };

/** The phone link and E.164 derive from the WhatsApp number (settings model: one number for both). */
export function phoneLinks(number: string, display: string) {
  return { display, href: `tel:+${number}`, e164: `+${number}` };
}

/** The only place the WhatsApp host is written (baseline WA-01). `number`: digits only, validated by the content schema. */
export function waMe(number: string, text?: string): string {
  return `https://wa.me/${number}${text === undefined ? "" : `?text=${encodeURIComponent(text)}`}`;
}

export const whatsappUrl = waMe(whatsappNumber);
export const whatsappHref = waMe(whatsappNumber, whatsappGreeting);

export const whatsappCta = { label: "דברו איתנו בוואטסאפ", href: whatsappHref } as const;

export const navigation: NavLink[] = [
  { label: "עמוד הבית", href: "/" },
  { label: "חופשות בארץ ובעולם", href: "/vacations" },
  { label: "עולם הקרוזים", href: "/cruises" },
  { label: "צור קשר", href: "/contact" },
];
