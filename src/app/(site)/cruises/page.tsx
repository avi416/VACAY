import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CategoryDialogs } from "@/components/sections/CategoryDialogs";
import { HeroShowcase } from "@/components/sections/HeroShowcase";
import { PageHero, PageInvite, RailCards, Section } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { cardHref, shipCards } from "@/lib/details";
import { contactHref, cruiseContactHref, routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.cruises.seo, routes.cruises);
}

export default async function CruisesPage() {
  const content = await getContent();
  const { cruises } = content;
  const { combine, future, lines, tips } = cruises;
  const combineChoice = combine.formChoice || combine.title;
  const ships = cruises.ships.items.filter((ship) => ship.image.src);
  const shipItems = shipCards(content);
  const cruiseForm = cruiseContactHref(content);

  return (
    <>
      {/* The ships change in a card in the corner of the photograph (under it on phones). */}
      <PageHero hero={cruises.hero} corner={ships.length ? <HeroShowcase items={ships} button={cruises.ships.button} href={cruiseForm} /> : undefined} />

      {cruises.types.items.length ? (
        <Section title={cruises.types.title} intro={cruises.types.intro}>
          <RailCards items={cruises.types.items} href={cardHref} />
        </Section>
      ) : null}

      {/* Recommended ships: each opens its own content window. */}
      {shipItems.length ? (
        <Section title={cruises.ships.title} intro={cruises.ships.intro}>
          <RailCards items={shipItems} href={cardHref} />
        </Section>
      ) : null}

      {/* The cruise lines' logos, each leading to the line's own site. */}
      {lines.companies.length ? (
        <Section id="lines" title={lines.title} intro={lines.intro}>
          <ul className="sx-lines">
            {lines.companies.map((line, index) => {
              const mark = line.logo.src
                ? <span className="sx-line-logo"><Image src={line.logo.src} alt={line.url ? "" : line.name} fill sizes="160px" className="object-contain" /></span>
                : <span dir="ltr">{line.name}</span>;
              return (
                <li key={index}>
                  {line.url ? <a href={line.url} target="_blank" rel="noopener noreferrer" aria-label={`${line.name}, האתר הרשמי (נפתח בלשונית חדשה)`} className="sx-line">{mark}</a> : <div className="sx-line">{mark}</div>}
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}

      {cruises.regions.items.length ? (
        <Section title={cruises.regions.title} intro={cruises.regions.intro}>
          <RailCards items={cruises.regions.items} href={cardHref} />
        </Section>
      ) : null}

      {/* Joining a cruise to a trip: each port opens the questionnaire with the port written in. */}
      {combine.title ? (
        <Section title={combine.title} intro={combine.text} wideIntro>
          {combine.ports.length ? (
            <>
              {combine.portsTitle ? <h3 className="mb-3 text-center text-sm font-semibold text-gold-700">{combine.portsTitle}</h3> : null}
              <ul className="sx-chips">
                {combine.ports.map((port, index) => <li key={index}><Link href={contactHref(`${combineChoice} ${port}`)} className="sx-chip">{port}</Link></li>)}
              </ul>
            </>
          ) : null}
          {combine.button ? <div className="mt-8 text-center"><Link href={contactHref(combineChoice)} className="btn btn-primary">{combine.button}</Link></div> : null}
        </Section>
      ) : null}

      {/* Sailings already announced for the coming years. */}
      {future.items.length ? (
        <Section title={future.title} intro={future.intro}>
          <ul className="sx-list sx-list-2">
            {future.items.map((item, index) => (
              <li key={index}>
                <h3>{item.title}</h3>
                {item.text ? <p>{item.text}</p> : null}
                {item.url && item.linkLabel ? (
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="sx-list-link">{item.linkLabel}<span className="sr-only"> (נפתח בלשונית חדשה)</span></a>
                ) : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {/* A few things worth knowing before the first cruise. */}
      {tips.items.length ? (
        <Section title={tips.title} intro={tips.intro}>
          <ul className="sx-list sx-list-3">
            {tips.items.map((tip, index) => <li key={index}><h3>{tip.title}</h3>{tip.text ? <p>{tip.text}</p> : null}</li>)}
          </ul>
        </Section>
      ) : null}

      <PageInvite title={cruises.invite.title} button={cruises.invite.button} href={cruiseForm} />

      <CategoryDialogs items={[...cruises.types.items, ...shipItems, ...cruises.regions.items]} content={content} />
    </>
  );
}
