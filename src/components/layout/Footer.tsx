import Link from "next/link";
import type { SiteContent } from "@/lib/content/model";
import { routes } from "@/lib/links";

/** The footer, as in the reference design: a thin line, the logo, and one row of small print. */
export function Footer({ content, year }: { content: SiteContent; year: number }) {
  const { brand, footer } = content.settings;
  return (
    <footer className="sx-footer">
      <div className="sx-footer-inner">
        <Link href="/" aria-label={`${brand.name}, לעמוד הבית`} className="sx-footer-logo">
          {/* eslint-disable-next-line @next/next/no-img-element -- the logo keeps its own proportions at a height set in CSS */}
          {brand.logo.src ? <img src={brand.logo.src} alt="" /> : <span className="font-display text-3xl font-bold">{brand.name}</span>}
        </Link>
        <div className="sx-footer-row">
          {footer.legalLabel ? (
            <nav aria-label="קישורים בתחתית"><Link href={routes.legal}>{footer.legalLabel}</Link></nav>
          ) : null}
          <p>© {year} {brand.name} · {footer.rights}</p>
          {footer.creditLabel ? (
            <p className="sx-footer-credit">
              {footer.creditLabel}
              <a href="https://akd-web-studio.com" target="_blank" rel="noopener noreferrer" aria-label={`${footer.credit}, האתר נפתח בלשונית חדשה`} className="inline-flex min-h-11 items-center">
                {/* The studio's white logo, painted in the text colour. */}
                <span aria-hidden="true" className="block h-[1lh] aspect-[879/324] bg-current [mask:url(/brand/akd.png)_center/contain_no-repeat] forced-color-adjust-none" />
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
