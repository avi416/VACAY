import type { SiteContent } from "@/lib/content/model";
import { siteUrl } from "@/lib/site-url";

/** Structured data for Google: the business as a travel agency. Only facts that exist in the content are emitted. */
export function JsonLd({ content }: { content: SiteContent }) {
  const { brand, contact, seo } = content.settings;
  const sameAs = [contact.instagram, contact.facebook, contact.tiktok].filter(Boolean);
  const data = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: brand.name,
    description: seo.description || undefined,
    url: siteUrl || undefined,
    telephone: contact.whatsapp ? `+${contact.whatsapp}` : undefined,
    email: contact.email || undefined,
    image: seo.image.src || undefined,
    openingHours: undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    areaServed: "IL",
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\u003c") }} />;
}
