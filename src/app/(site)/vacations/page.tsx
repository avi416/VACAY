import type { Metadata } from "next";
import { HeroShowcase } from "@/components/sections/HeroShowcase";
import { PageHero, PageInvite, RailCards, Section } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { contactHref, routes, tripContactHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.vacations.seo, routes.vacations);
}

export default async function VacationsPage() {
  const content = await getContent();
  const { vacations } = content;
  const showcase = vacations.showcase.items.filter((item) => item.image.src);
  const vacationForm = tripContactHref(content, "חופשה");

  return (
    <>
      {/* Destinations change in a card in the corner of the photograph (under it on phones). */}
      <PageHero hero={vacations.hero}
        corner={showcase.length ? <HeroShowcase items={showcase} button={vacations.showcase.button} href={vacationForm} /> : undefined} />

      {vacations.types.items.length ? (
        <Section flush title={vacations.types.title} intro={vacations.types.intro}>
          <RailCards items={vacations.types.items} href={(item) => detailHref(routes.vacations, item)} />
        </Section>
      ) : null}

      {/* Holidays in Israel: each opens the questionnaire with the place written in. */}
      {vacations.israel.items.length ? (
        <Section title={vacations.israel.title} intro={vacations.israel.intro}>
          <RailCards items={vacations.israel.items} href={(item) => contactHref(item.title)} />
        </Section>
      ) : null}

      {vacations.regions.items.length ? (
        <Section title={vacations.regions.title} intro={vacations.regions.intro}>
          <RailCards items={vacations.regions.items} href={(item) => detailHref(routes.vacations, item)} />
        </Section>
      ) : null}

      {/* Styles to start from: each opens the questionnaire with the style written in. */}
      {vacations.inspiration.items.length ? (
        <Section id="inspiration" title={vacations.inspiration.title} intro={vacations.inspiration.intro}>
          <RailCards items={vacations.inspiration.items} href={(item) => contactHref(item.title)} />
        </Section>
      ) : null}

      <PageInvite title={vacations.invite.title} button={vacations.invite.button} href={vacationForm} />
    </>
  );
}
