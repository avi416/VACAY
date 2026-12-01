import { site, whatsappNumber } from "@/content/site";
import type { ContentMap } from "@/lib/content/types";

type JsonLdNode = Record<string, unknown>;

export const ORGANIZATION_ID = `${site.url}/#organization`;

/** The agency as one static TravelAgency node; no physical address (none is published). */
/** `settings`: the published contact settings (E4-13b); the phone is the WhatsApp number, the socials become `sameAs`. */
export function organizationJsonLd(settings: Pick<ContentMap["settings"], "whatsapp" | "social"> = { whatsapp: whatsappNumber }): JsonLdNode {
  const sameAs = Object.values(settings.social ?? {}).filter(Boolean);
  return {
    "@type": "TravelAgency",
    "@id": ORGANIZATION_ID,
    name: site.name,
    url: site.url,
    description: site.description,
    logo: new URL("/images/logo/logo-vacay.png", site.url).href,
    telephone: `+${settings.whatsapp}`,
    areaServed: { "@type": "Country", name: "Israel" },
    knowsLanguage: "he-IL",
    ...(sameAs.length ? { sameAs } : {}),
  };
}
