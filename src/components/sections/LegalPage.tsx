import type { SiteContent } from "@/lib/content/model";

type Doc = SiteContent["legal"]["privacy"];

export function LegalPage({ doc, business, labels }: { doc: Doc; business: SiteContent["settings"]["business"]; labels: SiteContent["legal"]["labels"] }) {
  const details = [business.legalName, business.id ? `${labels.businessId} ${business.id}`.trim() : "", business.address].filter(Boolean);
  return (
    <>
      <section className="bg-ice pt-20">
        <div className="shell py-16">
          <h1 className="text-[clamp(2.4rem,6vw,4.25rem)] font-medium text-navy-800">{doc.title}</h1>
          {doc.updated ? <p className="mt-3 text-lg text-slate">{labels.updated} {doc.updated}</p> : null}
        </div>
      </section>
      <article className="shell max-w-3xl py-16 text-lg leading-relaxed text-ink">
        {doc.intro ? <p className="whitespace-pre-line text-xl text-slate">{doc.intro}</p> : null}
        {doc.sections.map((section, index) => (
          <section key={index} className="mt-10">
            {section.heading ? <h2 className="text-3xl font-medium text-navy-800">{section.heading}</h2> : null}
            {section.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, at) => <p key={at} className="mt-4 whitespace-pre-line">{paragraph}</p>)}
          </section>
        ))}
        {details.length ? <p className="mt-12 border-t border-foam pt-6 text-slate">{details.join(" · ")}</p> : null}
      </article>
    </>
  );
}
