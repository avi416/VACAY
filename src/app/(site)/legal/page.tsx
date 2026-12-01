import type { Metadata } from "next";
import { CookieSettingsButton } from "@/components/layout/CookieConsent";
import { getContent } from "@/lib/content/get";
import type { SiteContent } from "@/lib/content/model";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, { title: content.settings.footer.legalLabel, description: "" }, routes.legal);
}

type Doc = SiteContent["legal"]["privacy"];

/** One document of the legal page, under its own heading and anchor. */
function LegalDoc({ id, doc, labels }: { id: string; doc: Doc; labels: SiteContent["legal"]["labels"] }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-[#05979b] pt-[var(--hx-space-l)]">
      <h2 id={`${id}-title`} className="text-[length:var(--hx-text-h3)] leading-[1.3] text-navy-800">{doc.title}</h2>
      {doc.updated ? <p className="mt-2 text-[length:var(--hx-text-small)] text-slate">{labels.updated} {doc.updated}</p> : null}
      {doc.intro ? <p className="mt-4 whitespace-pre-line">{doc.intro}</p> : null}
      {doc.sections.map((section, index) => (
        <section key={index} className="mt-8">
          {section.heading ? <h3 className="text-[length:var(--hx-text-h4)] leading-[1.35] text-navy-800">{section.heading}</h3> : null}
          {section.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, at) => <p key={at} className="mt-3 whitespace-pre-line">{paragraph}</p>)}
        </section>
      ))}
    </section>
  );
}

/** Legal information on one page, as in the reference design: the privacy policy, the accessibility statement and the cookie settings. */
export default async function LegalPage() {
  const content = await getContent();
  const { legal, settings } = content;
  const { business, footer } = settings;
  const details = [business.legalName, business.id ? `${legal.labels.businessId} ${business.id}`.trim() : "", business.address].filter(Boolean);
  return (
    <div className="mx-auto w-full max-w-[120rem] px-[var(--page-gutter)] pb-[var(--section-y)] pt-[calc(var(--hx-header-block)+var(--section-y))]">
      <div className="mx-auto flex max-w-[65ch] flex-col gap-[var(--hx-space-xl)]">
        <h1 className="sx-title mx-auto text-center">{footer.legalLabel}</h1>
        <LegalDoc id="privacy-policy" doc={legal.privacy} labels={legal.labels} />
        <LegalDoc id="accessibility-statement" doc={legal.accessibility} labels={legal.labels} />
        {footer.cookiesLabel ? (
          <section aria-label={footer.cookiesLabel} className="border-t border-[#05979b] pt-[var(--hx-space-l)]">
            <CookieSettingsButton label={footer.cookiesLabel} />
          </section>
        ) : null}
        {details.length ? <p className="text-[length:var(--hx-text-small)] text-slate">{details.join(" · ")}</p> : null}
      </div>
    </div>
  );
}
