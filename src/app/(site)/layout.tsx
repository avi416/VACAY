import { cacheLife } from "next/cache";
import { CookieConsent } from "@/components/layout/CookieConsent";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MetaPixel } from "@/components/layout/MetaPixel";
import { SearchDialog } from "@/components/search/SearchDialog";
import { JsonLd } from "@/components/seo/JsonLd";
import { getContent } from "@/lib/content/get";
import { routes, whatsappHref } from "@/lib/links";
import { buildSearchIndex } from "@/lib/search";

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [content, year] = await Promise.all([getContent(), currentYear()]);
  const { brand, contact, navigation, marketing } = content.settings;
  const whatsapp = whatsappHref(contact);
  const links = [
    { href: routes.home, label: navigation.home },
    { href: routes.vacations, label: navigation.vacations },
    { href: routes.cruises, label: navigation.cruises },
    { href: routes.about, label: navigation.about },
    { href: routes.contact, label: navigation.contact },
  ].filter((item) => item.label);

  return (
    <>
      <Header links={links} logo={brand.logo} logoLight={brand.logoLight} brandName={brand.name} searchLabel={content.ui.search.button} />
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
