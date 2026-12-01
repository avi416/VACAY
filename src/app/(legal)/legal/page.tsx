import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/layout/CookieConsent";
import { LegalText } from "@/components/sections/LegalText";
import { getContent } from "@/lib/content/get";
import type { SiteContent } from "@/lib/content/model";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, { title: content.settings.footer.legalLabel, description: "" }, routes.legal);
}

type Doc = SiteContent["legal"]["terms"];

/** The anchors other pages link to (/legal#privacy-policy) stay fixed whatever the documents are called. */
const ids = { terms: "terms-of-use", privacy: "privacy-policy", accessibility: "accessibility-statement", licenses: "licenses" } as const;

function LegalSection({ id, doc, updatedLabel }: { id: string; doc: Doc; updatedLabel: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{doc.title}</h2>
      {doc.updated ? <p>{updatedLabel} {doc.updated}</p> : null}
      {doc.intro ? <LegalText text={doc.intro} /> : null}
      {doc.sections.map((section, index) => (
        <div key={index}>
          {section.heading ? <h3>{section.heading}</h3> : null}
          <LegalText text={section.body} />
        </div>
      ))}
    </section>
  );
}

/** Terms of use, privacy policy, accessibility statement and credits on one page, as in the reference design. Styles in app/sections.css. */
export default async function LegalPage() {
  const content = await getContent();
  const { legal, settings } = content;
  const docs = (Object.keys(ids) as (keyof typeof ids)[]).map((key) => ({ key, id: ids[key], doc: legal[key] })).filter(({ doc }) => doc.title || doc.sections.length);

  return (
    <div className="lg-page">
      <nav aria-label="מסמכים משפטיים" className="lg-nav">
        {docs.map(({ id, doc }) => <a key={id} href={`#${id}`}>{doc.nav || doc.title}</a>)}
      </nav>
      <article className="lg-article">
        <h1>{legal.title}</h1>
        {legal.notice ? <p role="note" className="lg-notice">{legal.notice}</p> : null}
        {docs.map(({ id, doc }) => <LegalSection key={id} id={id} doc={doc} updatedLabel={legal.labels.updated} />)}
      </article>
      <div className="lg-bottom">
        {legal.back ? <Link href="/" className="lg-return">{legal.back}</Link> : null}
        {settings.footer.cookiesLabel ? <CookieSettingsButton label={settings.footer.cookiesLabel} /> : null}
      </div>
    </div>
  );
}
