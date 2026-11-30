import type { SiteContent } from "@/lib/content/model";

export const routes = { home: "/", vacations: "/vacations", cruises: "/cruises", about: "/about", contact: "/contact", privacy: "/privacy", accessibility: "/accessibility" } as const;

type Contact = SiteContent["settings"]["contact"];

/** Empty when no number is configured, so callers can hide the button. */
export function whatsappHref(contact: Contact, message = contact.whatsappMessage): string {
  if (!/^[0-9]{8,20}$/.test(contact.whatsapp)) return "";
  return `https://wa.me/${contact.whatsapp}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function telHref(contact: Contact): string {
  const digits = contact.phone.replace(/[^0-9+]/g, "");
  if (!digits) return "";
  return `tel:${digits.startsWith("0") ? `+972${digits.slice(1)}` : digits}`;
}

/** Contact page with the topic prefilled. */
export const contactHref = (topic?: string) => (topic ? `${routes.contact}?topic=${encodeURIComponent(topic)}` : routes.contact);
