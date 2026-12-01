import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowIcon, HeroFrame } from "@/components/layout/HeroFrame";
import { CategoryDialogs } from "@/components/sections/CategoryDialogs";
import { ServiceStrip } from "@/components/sections/ServiceStrip";
import { RailCards, Section, ValuesRow, WhyAndFaq } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { cardHref, windowHref } from "@/lib/details";
import { navLinks, routes, tripContactHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.home.seo, routes.home);
}

export default async function HomePage() {
  const content = await getContent();
  const { home, services, settings } = content;
  const { brand } = settings;
  const worlds = [
    { ...home.worlds.vacations, href: routes.vacations, logo: brand.logo },
    { ...home.worlds.cruises, href: routes.cruises, logo: brand.logoCruises },
  ];
  const story = home.story.text.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);

  // The two worlds: in a notch of the opening photograph on a desktop, right under it on a phone.
  const cards = (
    <ul className="hx-worlds">
      {worlds.map((world) => (
        <li key={world.href}>
          <Link href={world.href} className="hx-world">
            <span className="hx-panel">
              {/* eslint-disable-next-line @next/next/no-img-element -- a logo at its own proportions, sized in CSS */}
              {world.logo.src ? <img src={world.logo.src} alt="" className="hx-logo" /> : null}
              <span className="hx-title">{world.title}</span>
              {world.button ? <span className="hx-action">{world.button}<ArrowIcon /></span> : null}
            </span>
            {world.image.src ? <Image src={world.image.src} alt="" fill sizes="(min-width: 832px) 18vw, 50vw" className="hx-world-photo" /> : null}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <HeroFrame images={[home.hero.image, ...home.hero.slides]} logo={brand.logo} brandName={brand.name} links={navLinks(content)}
        title={home.hero.title} subtitle={home.hero.subtitle} corner={cards} />

      {/* The services, moving slowly along a tilted band right under the opening photograph. */}
      <div id="services" className="scroll-mt-24 pt-[var(--hx-space-m)]">
        <ServiceStrip title={home.servicesTitle} items={services.items.map((item) => ({ icon: item.icon, title: item.title, href: cardHref(item) }))} />
      </div>

      {home.destinations.items.length ? (
        <Section id="destinations" title={home.destinations.title} intro={home.destinations.intro}>
          <RailCards items={home.destinations.items} href={(item) => windowHref(content, item.title)} />
        </Section>
      ) : null}

      {/* Who we are: two short paragraphs and a wide photograph. */}
      {home.story.title || story.length ? (
        <Section id="about" title={home.story.title}>
          {story.length ? <div className="sx-about-text">{story.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : null}
          {home.story.image.src ? (
            <div className="sx-about-photo"><Image src={home.story.image.src} alt={home.story.image.alt} fill sizes="(min-width: 1024px) 64rem, 100vw" className="object-cover" /></div>
          ) : null}
        </Section>
      ) : null}

      <WhyAndFaq why={home.why} faq={home.faq} href={tripContactHref(content, "חופשה")} />

      {/* What guides us, in one quiet row. */}
      {home.values.items.length ? <div className="sx-values-wrap"><ValuesRow items={home.values.items} /></div> : null}

      {/* Each service opens its own content window. */}
      <CategoryDialogs items={services.items} content={content} />
    </>
  );
}
