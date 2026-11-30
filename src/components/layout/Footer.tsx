import Image from "next/image";
import Link from "next/link";
import { Phone } from "lucide-react";
import { BrandIcon } from "@/components/ui/Icon";
import { CookieSettingsButton } from "@/components/layout/CookieConsent";
import { FooterInvite } from "@/components/layout/FooterInvite";
import type { SiteContent } from "@/lib/content/model";
import { navLinks, routes, telHref, whatsappHref } from "@/lib/links";

/** A light footer: the closing invitation, a thin line, then the logo with the menu, the ways to reach us and the small print, all centred. */
export function Footer({ content, year }: { content: SiteContent; year: number }) {
  const { brand, contact, navigation, footer } = content.settings;
  const whatsapp = whatsappHref(contact);
  const tel = telHref(contact);
  const social = ([["instagram", contact.instagram, "אינסטגרם"], ["facebook", contact.facebook, "פייסבוק"], ["tiktok", contact.tiktok, "טיקטוק"]] as const).filter(([, href]) => href);
  const links = [...navLinks(content), ...(navigation.services ? [{ href: routes.services, label: navigation.services }] : [])].filter((item) => item.href !== routes.home);
  const pill = "inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold ring-1 ring-teal-500/50 transition-colors hover:bg-mint";
  const small = "inline-block py-1.5 text-navy-800/75 transition-colors hover:text-teal-700";

  return (
    <footer className="bg-white text-navy-800">
      <FooterInvite title={footer.inviteTitle} text={footer.inviteText} button={footer.inviteButton} />
      <div className="shell"><div className="h-px bg-[linear-gradient(90deg,transparent,#05979b_50%,transparent)]" /></div>

      <div className="shell flex flex-col items-center pb-28 pt-12 text-center sm:pt-14 lg:pb-10">
        <Link href="/" aria-label={brand.name} className="relative block h-14 w-56">
          {brand.logo.src ? <Image src={brand.logo.src} alt={brand.logo.alt || brand.name} fill sizes="224px" className="object-contain" />
            : <span className="font-display text-4xl font-bold">{brand.name}</span>}
        </Link>
        {footer.text ? <p className="mt-4 max-w-xl text-base leading-relaxed text-slate">{footer.text}</p> : null}

        <nav aria-label="קישורים בתחתית האתר" className="mt-6">
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 font-semibold">
            {links.map((item) => <li key={item.href}><Link href={item.href} className="inline-block py-1.5 transition-colors hover:text-teal-700">{item.label}</Link></li>)}
          </ul>
        </nav>

        <ul className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {tel ? <li><a href={tel} className={pill}><Phone className="size-4 text-teal-700" aria-hidden="true" /><span dir="ltr">{contact.phone}</span></a></li> : null}
          {whatsapp ? <li><a href={whatsapp} target="_blank" rel="noopener noreferrer" className={pill}><BrandIcon name="whatsapp" className="size-5 text-[#128c4b]" />{footer.whatsappLabel}</a></li> : null}
          {contact.email ? <li><a href={`mailto:${contact.email}`} dir="ltr" className={pill}>{contact.email}</a></li> : null}
          {social.map(([name, href, label]) => (
            <li key={name}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-11 place-items-center rounded-full ring-1 ring-teal-500/50 transition-colors hover:bg-mint"><BrandIcon name={name} className="size-5" /></a></li>
          ))}
        </ul>
        {contact.hours ? <p className="mt-3 text-slate">{contact.hours}</p> : null}

        <div className="mt-8 flex flex-col items-center gap-x-8 gap-y-2 text-sm lg:flex-row">
          <ul className="flex flex-wrap items-center justify-center gap-x-5">
            <li><Link href={routes.privacy} className={small}>{footer.privacyLabel}</Link></li>
            <li><Link href={routes.accessibility} className={small}>{footer.accessibilityLabel}</Link></li>
            <li><CookieSettingsButton label={footer.cookiesLabel} /></li>
          </ul>
          <p className="text-navy-800/75">© {year} {brand.name} · {footer.rights}</p>
          {footer.credit ? (
            <p className="inline-flex items-center gap-2.5 text-navy-800/75">
              <span className="whitespace-nowrap">{footer.creditLabel}</span>
              <a href="https://akd-web-studio.com" target="_blank" rel="noopener noreferrer" aria-label={`${footer.credit}, לאתר הסטודיו`} className="inline-flex py-2 opacity-80 transition-opacity hover:opacity-100">
                {/* The studio's white logo, painted navy for the light background. */}
                <span aria-hidden="true" className="block h-6 w-[66px] bg-navy-800 [mask:url(/brand/akd.png)_center/contain_no-repeat]" />
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
