import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft } from "lucide-react";
import { HeroFrame } from "@/components/layout/HeroFrame";
import { ServiceStrip } from "@/components/sections/ServiceStrip";
import { ProcessSteps, RailCards, SectionHeading, ServicesGrid, ValuesRow, WhyAndFaq } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { detailHref, hrefByTitle } from "@/lib/details";
import { navLinks, routes, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.home.seo, routes.home);
}

export default async function HomePage() {
  const content = await getContent();
  const { home, services, settings, about } = content;
  const { brand } = settings;
  const worlds = [
    { ...home.worlds.vacations, href: routes.vacations, logo: brand.logo },
    { ...home.worlds.cruises, href: routes.cruises, logo: brand.logoCruises },
  ];

  // The two worlds: in a notch of the opening photograph on a desktop, right under it on a phone.
  const cards = (
    <ul className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:gap-3">
      {worlds.map((world) => (
        <li key={world.href}>
          <Link href={world.href} className="card-zoom group relative isolate flex aspect-square flex-col items-center overflow-hidden rounded-2xl bg-lagoon-800 p-3 text-center text-white ring-2 ring-inset ring-teal-400/70 sm:aspect-[4/3] sm:p-5 lg:aspect-[9/10] lg:rounded-[1.25rem]">
            <span className="absolute inset-0 -z-10">
              <Photo image={world.image} sizes="(min-width: 1024px) 18vw, 50vw" />
              <span className="absolute inset-0 bg-gradient-to-b from-white/85 via-white/0 via-40% to-lagoon-800/75" />
            </span>
            {world.logo.src ? <span className="relative block h-8 w-full max-w-32 sm:h-11 sm:max-w-44"><Photo image={{ src: world.logo.src, alt: "" }} sizes="176px" tone={false} className="!object-contain" /></span> : null}
            <span className="mt-auto block font-display text-xl leading-tight [text-shadow:0_2px_14px_rgb(4_45_66/0.5)] sm:text-3xl">{world.title}</span>
            {world.button ? <span className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-navy-800 transition-colors group-hover:bg-teal-100 sm:mt-3 sm:min-h-10 sm:px-4">{world.button}<ArrowLeft className="size-4" aria-hidden="true" /></span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <HeroFrame tall images={[home.hero.image, ...home.hero.slides]} logo={brand.logo} brandName={brand.name} links={navLinks(content)} searchLabel={content.ui.search.button} corner={cards}>
        {home.hero.eyebrow ? <p className="eyebrow on-dark hero-rise">{home.hero.eyebrow}</p> : null}
        <h1 className="hero-rise mt-2 max-w-4xl text-[clamp(2.25rem,6.4vw,6.5rem)] leading-[1.04] sm:mt-3" style={{ "--delay": "120ms" } as CSSProperties}>{home.hero.title}</h1>
        {home.hero.subtitle ? <p className="hero-rise mt-3 max-w-xl text-base leading-relaxed text-white/90 sm:mt-5 sm:text-2xl" style={{ "--delay": "260ms" } as CSSProperties}>{home.hero.subtitle}</p> : null}
      </HeroFrame>

      {/* The services, moving slowly along a tilted band. */}
      <ServiceStrip items={services.items.map((item) => ({ icon: item.icon, title: item.title, href: detailHref(routes.services, item) }))} />

      {home.destinations.items.length ? (
        <section id="destinations" className="bg-white pb-16 pt-6 sm:pb-24 sm:pt-10">
          <div className="shell">
            <SectionHeading eyebrow={home.destinations.eyebrow} title={home.destinations.title} intro={home.destinations.intro} />
            <RailCards items={home.destinations.items} label={home.destinations.title} href={(item) => hrefByTitle(content, item.title)} />
          </div>
        </section>
      ) : null}

      {/* One opening statement beside two photographs. */}
      <section className="bg-mint py-16 sm:py-24 lg:py-28">
        <div className="shell grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <Reveal>
            {home.intro.eyebrow ? <p className="eyebrow">{home.intro.eyebrow}</p> : null}
            <p className="text-metal mt-3 font-display text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.15]">{home.intro.title}</p>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-slate">{home.intro.text}</p>
            {home.intro.link ? <Link href={routes.about} className="text-link mt-8 text-navy-800">{home.intro.link}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
          </Reveal>
          <div className="grid grid-cols-2 gap-3 lg:gap-4">
            <Reveal kind="wipe" className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-foam lg:rounded-[1.75rem]"><Photo image={home.intro.image} sizes="(min-width: 1024px) 28vw, 45vw" /></Reveal>
            <Reveal kind="wipe" delay={200} className="relative mt-10 aspect-[3/4] overflow-hidden rounded-2xl bg-foam lg:mt-20 lg:rounded-[1.75rem]"><Photo image={home.intro.image2} sizes="(min-width: 1024px) 28vw, 45vw" /></Reveal>
          </div>
        </div>
      </section>

      <ServicesGrid services={services} />

      <ProcessSteps eyebrow={home.process.eyebrow} title={home.process.title} intro={home.process.intro} steps={home.process.steps} stepLabel={home.process.stepLabel} image={home.process.image} />

      {home.testimonials.items.length ? (
        <section className="bg-ice py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow={home.testimonials.eyebrow} title={home.testimonials.title} />
            <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {home.testimonials.items.map((item, index) => (
                <li key={index}>
                  <Reveal delay={(index % 3) * 80} className="h-full rounded-2xl bg-white p-7 lg:rounded-[1.5rem] lg:p-9">
                    <blockquote className="font-display text-2xl leading-snug text-navy-800">״{item.text}״</blockquote>
                    <p className="mt-6 font-bold text-ink">{item.name}</p>
                    {item.trip ? <p className="text-slate">{item.trip}</p> : null}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <WhyAndFaq why={home.why} faq={home.faq} whatsapp={whatsappHref(settings.contact)} />

      {/* What guides us, in one quiet row. */}
      {about.values.items.length ? (
        <section className="bg-white pb-6 pt-2 sm:pb-10">
          <div className="shell"><ValuesRow items={about.values.items} /></div>
        </section>
      ) : null}
    </>
  );
}
