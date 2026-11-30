import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { CookieConsent, CookieSettingsButton } from "@/components/layout/CookieConsent";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { MetaPixel } from "@/components/layout/MetaPixel";
import { getContent } from "@/lib/content/get";
import { routes, whatsappHref } from "@/lib/links";

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/** Campaign pages: the logo and nothing to wander off to, so the visitor stays with the offer. */
export default async function LandingLayout({ children }: LayoutProps<"/">) {
  const [content, year] = await Promise.all([getContent(), currentYear()]);
  const { brand, contact, marketing } = content.settings;
  const { footer } = content.settings;
  return (
    <>
      <header className="absolute inset-x-0 top-0 z-40">
        <div className="shell flex h-20 items-center">
          <Link href={routes.home} aria-label={brand.name} className="relative block h-11 w-44">
            {brand.logoLight.src ? <Image src={brand.logoLight.src} alt="" fill sizes="176px" priority className="object-contain object-right" /> : <span className="font-display text-3xl text-white">{brand.name}</span>}
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <footer className="bg-navy-950 text-white/70">
        <div className="shell flex flex-col items-center justify-between gap-2 pb-24 pt-6 text-sm sm:flex-row">
          <p>© {year} {brand.name}. {footer.rights}</p>
          <ul className="flex flex-wrap items-center gap-x-5">
            <li><Link href={routes.privacy} className="inline-block py-2 hover:text-white">{footer.privacyLabel}</Link></li>
            <li><Link href={routes.accessibility} className="inline-block py-2 hover:text-white">{footer.accessibilityLabel}</Link></li>
            <li><CookieSettingsButton label={footer.cookiesLabel} /></li>
          </ul>
        </div>
      </footer>
      <FloatingActions whatsappHref={whatsappHref(contact)} />
      <CookieConsent texts={content.ui.cookies} />
      <MetaPixel pixelId={marketing.metaPixelId} />
    </>
  );
}
