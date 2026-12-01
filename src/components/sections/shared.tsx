import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowIcon, HeroFrame } from "@/components/layout/HeroFrame";
import { Icon } from "@/components/ui/Icon";
import type { ImageValue } from "@/lib/content/fields";
import { getContent } from "@/lib/content/get";
import type { IconName, SiteContent } from "@/lib/content/model";
import { detailHref } from "@/lib/details";
import { navLinks, routes } from "@/lib/links";

/*
 * The sections of the pages, built like the reference design. Their look lives in app/sections.css.
 */

/** A section heading: centred, in navy with a steel sheen, a short grey line under it. */
export function SectionHeading({ title, intro, wide = false, as: Heading = "h2" }: { title: string; intro?: string; wide?: boolean; as?: "h1" | "h2"; eyebrow?: string }) {
  if (!title && !intro) return null;
  return (
    <div className="sx-head">
      {title ? <Heading className="sx-title">{title}</Heading> : null}
      {intro ? <p className={`sx-intro ${wide ? "sx-intro-wide" : ""}`}>{intro}</p> : null}
    </div>
  );
}

/** The same heading under another name, for pages that open with it. */
export function Statement({ title, text, as = "h2" }: { title: string; text?: string; as?: "h1" | "h2"; eyebrow?: string }) {
  return <SectionHeading title={title} intro={text} as={as} />;
}

/** A section: the page's width and side margins, with room above it, and its heading. `flush` sits close to the opening photograph. */
export function Section({ id, title, intro, wideIntro = false, flush = false, className = "", children }: { id?: string; title: string; intro?: string; wideIntro?: boolean; flush?: boolean; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`sx-section ${flush ? "sx-flush" : ""} ${className}`}>
      <SectionHeading title={title} intro={intro} wide={wideIntro} />
      {children}
    </section>
  );
}

type HeroContent = { title: string; subtitle: string; image: ImageValue };

/** Hero for the inner pages: the page's photograph in the same frame as the home page, with an optional card in its corner. */
export async function PageHero({ hero, corner }: { hero: HeroContent; corner?: ReactNode }) {
  const content = await getContent();
  const { brand } = content.settings;
  return <HeroFrame images={[hero.image]} logo={brand.logo} brandName={brand.name} links={navLinks(content)} title={hero.title} subtitle={hero.subtitle} corner={corner} half />;
}

/** The closing invitation of a page: one centred line and a button to the questionnaire. */
export function PageInvite({ title, button, href }: { title: string; button: string; href: string }) {
  if (!title) return null;
  return (
    <section className="sx-cta">
      <div className="sx-cta-inner">
        <h2 className="sx-title">{title}</h2>
        {button ? <Link href={href} className="btn btn-primary"><span>{button}</span><ArrowIcon /></Link> : null}
      </div>
    </section>
  );
}

type Card = { title: string; text?: string; image: ImageValue };

/**
 * The one card style for every collection on the site: the photograph fills the card, the name and a line of text
 * on a navy band at its foot. Phones: one row moved with a thumb. Wide screens: every card side by side across the frame.
 */
export function RailCards<T extends Card>({ items, href }: { items: T[]; href: (item: T) => string; label?: string }) {
  if (!items.length) return null;
  return (
    <div className="sx-rail-frame">
      <ul className="sx-rail">
        {items.map((item, index) => (
          <li key={index}>
            <article className={`sx-card ${item.image.src ? "" : "sx-card-blank"}`}>
              {item.image.src ? <Image src={item.image.src} alt="" fill sizes="(min-width: 960px) 17vw, 70vw" className="sx-card-photo" /> : null}
              <div className="sx-card-body">
                <h3 className="sx-card-title">
                  <Link href={href(item)} className="sx-card-action"><span>{item.title}</span><span className="sx-card-arrow"><ArrowIcon /></span></Link>
                </h3>
                {item.text ? <p className="sx-card-text">{item.text}</p> : null}
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The extra services, in the same photo cards as every other collection on the site. */
export function ServicesGrid({ services }: { services: SiteContent["services"] }) {
  if (!services.items.length) return null;
  return (
    <Section title={services.title} intro={services.intro}>
      <RailCards items={services.items} href={(item) => detailHref(routes.services, item)} />
    </Section>
  );
}

/** Why us beside the common questions on a wide screen, one after the other on a phone. */
export function WhyAndFaq({ why, faq, href }: { why: SiteContent["home"]["why"]; faq: SiteContent["home"]["faq"]; href: string }) {
  if (!why.title && !faq.items.length) return null;
  return (
    <div id="faq" className="sx-whyfaq faq">
      {why.title ? (
        <section aria-labelledby="why-title">
          <div className="sx-why">
            <h2 id="why-title" className="sx-why-title">{why.title}</h2>
            {why.text ? <p className="sx-why-text">{why.text}</p> : null}
            {why.points.length ? (
              <ul className="sx-why-list">
                {why.points.map((point, index) => (
                  <li key={index} className="sx-why-item">
                    <span className="sx-why-mark" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            ) : null}
            {why.button ? <Link href={href} className="btn btn-primary"><span>{why.button}</span><ArrowIcon /></Link> : null}
          </div>
        </section>
      ) : null}

      {faq.items.length ? (
        <section aria-labelledby="faq-title" className="sx-faq">
          <h2 id="faq-title" className="sx-faq-title">{faq.title}</h2>
          <div className="sx-faq-list">
            {faq.items.map((item, index) => (
              <details key={index} className="sx-faq-item">
                <summary className="sx-faq-summary">
                  <span>{item.question}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="sx-faq-icon" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5v14" /></svg>
                </summary>
                <p className="sx-faq-answer whitespace-pre-line">{item.answer}</p>
              </details>
            ))}
          </div>
          {/* The questions and answers, for search engines. */}
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "FAQPage",
            mainEntity: faq.items.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
          }).replace(/</g, "\\u003c") }} />
        </section>
      ) : null}
    </div>
  );
}

/** The values in one row with thin lines between them, a round pale plate behind each icon. Two by two on a phone. */
export function ValuesRow({ items, withText = false }: { items: { icon: IconName; title: string; text: string }[]; withText?: boolean }) {
  if (!items.length) return null;
  return (
    <div className="sx-values" style={{ "--n": items.length } as CSSProperties}>
      <ul className="sx-values-list">
        {items.map((item, index) => (
          <li key={index} className="sx-values-item">
            <span className="sx-values-plate"><Icon name={item.icon} /></span>
            <span className="sx-values-text">{item.title}</span>
            {withText && item.text ? <span className="text-base font-normal text-slate">{item.text}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
