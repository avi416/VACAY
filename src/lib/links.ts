import type { SiteContent } from "@/lib/content/model";

export const routes = { home: "/", vacations: "/vacations", cruises: "/cruises", about: "/about", services: "/services", contact: "/contact", landing: "/go", legal: "/legal", privacy: "/privacy", accessibility: "/accessibility" } as const;

type Contact = SiteContent["settings"]["contact"];

/** The main menu, in the order it appears everywhere. Items with no label are left out. */
export function navLinks(content: SiteContent): { href: string; label: string }[] {
  const { navigation } = content.settings;
  return [
    { href: routes.home, label: navigation.home },
    { href: routes.vacations, label: navigation.vacations },
    { href: routes.cruises, label: navigation.cruises },
    { href: routes.about, label: navigation.about },
    { href: routes.contact, label: navigation.contact },
  ].filter((item) => item.label);
}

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

/** The questionnaire with an answer already chosen: the shortest of the form's answers that contains `word` ("קרוז", "חופשה"). */
export function tripContactHref(content: SiteContent, word: string): string {
  const choice = content.contact.form.tripTypes.filter((option) => option.includes(word)).sort((a, b) => a.length - b.length)[0];
  return contactHref(choice);
}
export const cruiseContactHref = (content: SiteContent) => tripContactHref(content, "קרוז");

/** Address segment made from a Hebrew or English name: "חופים ואיים" becomes "חופים-ואיים". */
export function slugify(name: string): string {
  return name.trim().toLowerCase().replace(/["'״׳`.,:;!?()\[\]{}\/\\#%&+=<>|^~*@$]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}
