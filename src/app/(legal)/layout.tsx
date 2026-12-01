import { CookieConsent } from "@/components/layout/CookieConsent";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { MetaPixel } from "@/components/layout/MetaPixel";
import { getContent } from "@/lib/content/get";
import { whatsappHref } from "@/lib/links";

/** The legal page stands on its own, as in the reference design: no site bar and no footer, only its own links. */
export default async function LegalLayout({ children }: LayoutProps<"/">) {
  const content = await getContent();
  const { contact, marketing } = content.settings;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-[#17b8af] focus:px-5 focus:py-2 focus:font-bold focus:text-navy-800">דילוג לתוכן</a>
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <FloatingActions whatsappHref={whatsappHref(contact)} />
      <CookieConsent texts={content.ui.cookies} />
      <MetaPixel pixelId={marketing.metaPixelId} />
    </>
  );
}
