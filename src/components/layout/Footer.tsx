import Image from "next/image";
import Link from "next/link";
import { BrandIcon } from "@/components/ui/Icon";
import { CookieSettingsButton } from "@/components/layout/CookieConsent";
import { FooterInvite } from "@/components/layout/FooterInvite";
import type { SiteContent } from "@/lib/content/model";
import { routes, telHref, whatsappHref } from "@/lib/links";

export function Footer({ content, year }: { content: SiteContent; year: number }) {
  const { brand, contact, navigation, footer } = content.settings;
  const whatsapp = whatsappHref(contact);
  const tel = telHref(contact);
  const social = ([["instagram", contact.instagram, "אינסטגרם"], ["facebook", contact.facebook, "פייסבוק"], ["tiktok", contact.tiktok, "טיקטוק"]] as const).filter(([, href]) => href);
  const links = [
    [routes.home, navigation.home], [routes.vacations, navigation.vacations], [routes.cruises, navigation.cruises],
    [routes.services, navigation.services], [routes.about, navigation.about], [routes.contact, navigation.contact],
  ] as const;

  return (
    <footer className="bg-gradient-to-b from-[#0d6582] to-lagoon-800 text-white">
      <FooterInvite title={footer.inviteTitle} text={footer.inviteText} button={footer.inviteButton} />
      <div className="shell relative grid gap-12 pb-12 pt-14 sm:pt-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="relative h-14 w-56">
            {brand.logoLight.src ? <Image src={brand.logoLight.src} alt={brand.logoLight.alt || brand.name} fill sizes="224px" className="object-contain object-right" />
              : <span className="font-display text-4xl font-medium">{brand.name}</span>}
          </div>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/80">{footer.text}</p>
          {social.length ? (
            <ul className="mt-6 flex gap-3">
              {social.map(([name, href, label]) => (
                <li key={name}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-11 place-items-center rounded-full border border-white/30 transition-colors hover:bg-white hover:text-navy-800"><BrandIcon name={name} className="size-5" /></a></li>
              ))}
            </ul>
          ) : null}
        </div>
        <nav aria-label="קישורים בתחתית האתר">
          <h2 className="font-sans text-sm font-bold tracking-widest text-teal-300">{footer.navTitle}</h2>
          <ul className="mt-4 grid gap-1">
            {links.map(([href, label]) => <li key={href}><Link href={href} className="inline-block py-1.5 text-lg text-white/85 hover:text-white">{label}</Link></li>)}
          </ul>
        </nav>
        <div>
          <h2 className="font-sans text-sm font-bold tracking-widest text-teal-300">{footer.contactTitle}</h2>
          <ul className="mt-4 grid gap-2 text-lg text-white/85">
            {tel ? <li><a href={tel} dir="ltr" className="inline-block py-1 hover:text-white">{contact.phone}</a></li> : null}
            {whatsapp ? <li><a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-1 hover:text-white"><BrandIcon name="whatsapp" className="size-5" />{footer.whatsappLabel}</a></li> : null}
            {contact.email ? <li><a href={`mailto:${contact.email}`} dir="ltr" className="inline-block py-1 hover:text-white">{contact.email}</a></li> : null}
            {contact.hours ? <li className="py-1">{contact.hours}</li> : null}
          </ul>
        </div>
      </div>
      {brand.logoLight.src ? (
        <div aria-hidden="true" className="shell pb-6 pt-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative, full-width wordmark */}
          <img src={brand.logoLight.src} alt="" loading="lazy" className="w-full opacity-[0.14]" />
        </div>
      ) : null}
      <div className="relative border-t border-white/15">
        <div className="shell flex flex-col items-center justify-between gap-3 pb-24 pt-5 text-sm text-white/80 md:flex-row">
          <p>© {year} {brand.name}. {footer.rights}</p>
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <li><Link href={routes.privacy} className="inline-block py-2 hover:text-white">{footer.privacyLabel}</Link></li>
            <li><Link href={routes.accessibility} className="inline-block py-2 hover:text-white">{footer.accessibilityLabel}</Link></li>
            <li><CookieSettingsButton label={footer.cookiesLabel} /></li>
          </ul>
          {footer.credit ? (
            <p className="inline-flex items-center gap-3">
              <span className="whitespace-nowrap">{footer.creditLabel}</span>
              <a href="https://akd-web-studio.com" target="_blank" rel="noopener noreferrer" aria-label={`${footer.credit}, לאתר הסטודיו`} className="inline-flex py-2 opacity-80 transition-opacity hover:opacity-100">
                <Image src="/brand/akd.png" alt="" width={66} height={24} className="h-6 w-auto" />
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
