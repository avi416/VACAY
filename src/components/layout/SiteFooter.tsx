import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";
import { dialogCopy } from "@/content/shared";
import { filledSocials, SOCIAL_LABELS } from "@/components/ui/SocialLinks";
import type { ContentMap } from "@/lib/content/types";
import { container } from "@/lib/styles";

// Owner decision: the only AKD mention on the site is this build credit (allowlisted in tests/forbidden-strings).
const BUILDER = { href: "https://akd-web-studio.com", label: "AKD Studio, האתר נפתח בלשונית חדשה", logo: "/images/logo/akd-logo-white.png" } as const;


// Read once when the module loads (at build), not during render: prerendering rejects `new Date()` in render.
const YEAR = new Date().getFullYear();

const item = "inline-flex min-h-11 items-center px-2xs";
const link = `${item} hover:text-teal`;

/** Owner 2026-11-30: a clean footer on the page, no surface: one thin edge line, the logo, then one centred row
    (legal, cookie preferences, copyright, the AKD credit) that wraps on narrow screens. */
type Props = Partial<Pick<ContentMap["settings"], "footerText" | "social">>;

/** E4-13b: `footerText` and `social` are the published settings (layout); no socials = the row shows no social links. */
export function SiteFooter({ footerText = "כל הזכויות שמורות", social = {} }: Props = {}) {
  const socials = filledSocials(social);
  // The bottom margin keeps it above the home indicator. Owner: no empty scroll below the footer, so it drops the room
  // floating-actions.module.css reserves for the cluster under the last block (pb-0!); the cluster sits in the start
  // corner and the centred rows stay clear of it.
  return <footer className={`${container} mb-[max(var(--cube-gap),env(safe-area-inset-bottom))] pb-0!`}><div className="flex flex-col items-center gap-xs border-t border-edge pt-(--section-y-compact) text-center text-small">
    {/* Raster logo: fluid --logo-footer height (40-56px, 166-233px wide), capped at its 112px natural height (design-spec Fluid components). */}
    <Link href="/" className="inline-flex min-h-11 items-center">
      <Image src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY - לעמוד הבית" sizes="233px" className="h-(--logo-footer) max-h-[112px] w-auto" />
    </Link>
    <div className="flex flex-wrap items-center justify-center gap-x-s">
      <nav aria-label="קישורים בתחתית">
        <ul className="flex flex-wrap items-center justify-center gap-x-s">
          <li><Link href="/legal" prefetch={false} className={link}>מידע משפטי</Link></li>
          {socials.map(({ network, href }) => (
            <li key={network}><a href={href} target="_blank" rel="noopener noreferrer" className={link}>{SOCIAL_LABELS[network]}<span className="sr-only"> ({dialogCopy.newTab})</span></a></li>
          ))}
        </ul>
      </nav>
      {/* Copyright and the external build credit are not site navigation, so they stay outside the nav landmark. */}
      <p className={item}>© {YEAR} {site.name} · {footerText}</p>
      <p className="inline-flex items-center gap-2xs px-2xs">
        נבנה ועוצב ע״י
        <a href={BUILDER.href} target="_blank" rel="noopener noreferrer" aria-label={BUILDER.label} className="inline-flex min-h-11 items-center">
          {/* The white AKD mark as a mask filled with the row's text colour, so it shows on any surface; 879:324, 1lh high (~22px). */}
          <span aria-hidden="true" data-mark={BUILDER.logo} className="block h-lh aspect-[879/324] bg-current mask-contain mask-center mask-no-repeat forced-color-adjust-none" style={{ maskImage: `url(${BUILDER.logo})`, WebkitMaskImage: `url(${BUILDER.logo})` }} />
        </a>
      </p>
    </div>
  </div></footer>;
}
