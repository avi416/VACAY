import { cacheLife } from "next/cache";
import { CookieConsent } from "@/components/layout/CookieConsent";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MetaPixel } from "@/components/layout/MetaPixel";
import { SearchDialog } from "@/components/search/SearchDialog";
import { JsonLd } from "@/components/seo/JsonLd";
import { getContent } from "@/lib/content/get";
import { navLinks, whatsappHref } from "@/lib/links";
import { buildSearchIndex } from "@/lib/search";

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [content, year] = await Promise.all([getContent(), currentYear()]);
  const { brand, contact, marketing } = content.settings;
  const whatsapp = whatsappHref(contact);

  return (
    <>
      <Header links={navLinks(content)} logo={brand.logo} brandName={brand.name} searchLabel={content.ui.search.button} />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer content={content} year={year} />
      <FloatingActions whatsappHref={whatsapp} />
      <SearchDialog items={buildSearchIndex(content)} texts={content.ui.search} />
      <CookieConsent texts={content.ui.cookies} />
      <MetaPixel pixelId={marketing.metaPixelId} />
      <JsonLd content={content} />
    </>
  );
}
