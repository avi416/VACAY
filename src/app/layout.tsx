import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFrame } from "@/components/layout/SiteFrame";
import { WhatsappProvider } from "@/components/sections/WhatsappSettings";
import { site } from "@/content/site";
import { getPublished } from "@/lib/content";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationJsonLd } from "@/lib/structured-data";
import { defaultTitle, robotsMetadata, siteVerification, socialImage } from "@/lib/seo";
import { ScrollPosition } from "@/components/layout/ScrollPosition";
import { googleSans } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPublished("settings");
  return {
    metadataBase: new URL(site.url),
    title: { default: defaultTitle, template: `%s | ${site.name}` },
    description: site.description,
    robots: robotsMetadata,
    verification: siteVerification(seo.googleVerification),
    openGraph: { type: "website", locale: "he_IL", siteName: site.name, title: defaultTitle, description: site.description, images: [socialImage] },
  };
}

export const viewport: Viewport = {
  // tokens.json colors.ground (palette v5 H9). Metadata needs a literal, not a CSS variable.
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // E4-13b: the managed contact settings (cached with the content tag; schema-checked, defaults on failure).
  const settings = await getPublished("settings");
  const wa = { whatsapp: settings.whatsapp, whatsappGreeting: settings.whatsappGreeting };
  return (
    <html lang="he" dir="rtl" data-scroll-behavior="smooth" className={`${googleSans.variable} antialiased`}>
      <body className="min-h-dvh font-sans">
        <JsonLd data={{
          "@context": "https://schema.org",
          "@graph": [
            organizationJsonLd(settings),
            { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, inLanguage: "he-IL", publisher: { "@id": `${site.url}/#organization` } },
          ],
        }} />
        <a
          href="#content"
          className="fixed top-xs start-m z-50 -translate-y-24 rounded-full bg-gold px-s py-xs font-bold text-ink transition-transform focus:translate-y-0"
        >
          דילוג לתוכן
        </a>
        <WhatsappProvider value={wa}>
          <SiteFrame header={<SiteHeader />} footer={<SiteFooter footerText={settings.footerText} social={settings.social} />}>{children}</SiteFrame>
        </WhatsappProvider>
        <FloatingActions whatsappHref={buildWhatsappUrl(wa.whatsappGreeting, wa.whatsapp)} />
        <Suspense fallback={null}><ScrollPosition /></Suspense>
      </body>
    </html>
  );
}
