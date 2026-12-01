import type { Metadata } from "next";
import { CategoryDialogs } from "@/components/sections/CategoryDialogs";
import { HeroShowcase } from "@/components/sections/HeroShowcase";
import { PageHero, PageInvite, RailCards, Section } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { cardHref } from "@/lib/details";
import { routes, tripContactHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.vacations.seo, routes.vacations);
}

export default async function VacationsPage() {
  const content = await getContent();
  const { vacations } = content;
  const { types, israel, regions, inspiration, testimonials } = vacations;
  const showcase = vacations.showcase.items.filter((item) => item.image.src);
  const vacationForm = tripContactHref(content, "חופשה");

  return (
    <>
      {/* Destinations change in a card in the corner of the photograph (under it on phones). */}
      <PageHero hero={vacations.hero}
        corner={showcase.length ? <HeroShowcase items={showcase} button={vacations.showcase.button} href={vacationForm} /> : undefined} />

      {/* Every card opens its own content window on this page. */}
      {types.items.length ? (
        <Section flush title={types.title} intro={types.intro}>
          <RailCards items={types.items} href={cardHref} />
        </Section>
      ) : null}

      {israel.items.length ? (
        <Section title={israel.title} intro={israel.intro}>
          <RailCards items={israel.items} href={cardHref} />
        </Section>
      ) : null}

      {regions.items.length ? (
        <Section title={regions.title} intro={regions.intro}>
          <RailCards items={regions.items} href={cardHref} />
        </Section>
      ) : null}

      {inspiration.items.length ? (
        <Section id="inspiration" title={inspiration.title} intro={inspiration.intro}>
          <RailCards items={inspiration.items} href={cardHref} />
        </Section>
      ) : null}

      {/* Words from travellers: only real ones, added in the admin. */}
      {testimonials.items.length ? (
        <Section id="testimonials" title={testimonials.title}>
          <ul className="sx-quotes">
            {testimonials.items.map((quote, index) => (
              <li key={index}>
                <figure className="sx-quote">
                  <blockquote>״{quote.text}״</blockquote>
                  <figcaption><strong>{quote.name}</strong>{quote.trip}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <PageInvite title={vacations.invite.title} button={vacations.invite.button} href={vacationForm} />

      <CategoryDialogs items={[...types.items, ...israel.items, ...regions.items, ...inspiration.items]} content={content} />
    </>
  );
}
