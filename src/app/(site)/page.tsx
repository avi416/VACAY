import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { HeroFrame } from "@/components/layout/HeroFrame";
import { CtaBand, Faq, ProcessSteps, RailCards, SectionHeading, ServicesGrid } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { hrefByTitle } from "@/lib/details";
import { navLinks, routes, whatsappHref } from "@/lib/links";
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

  // The two worlds: in a notch of the opening photograph on a desktop, right under it on a phone.
  const cards = (
    <ul className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:gap-3">
      {worlds.map((world) => (
        <li key={world.href}>
          <Link href={world.href} className="card-zoom group relative isolate flex aspect-square flex-col items-center overflow-hidden rounded-2xl bg-lagoon-800 p-3 text-center text-white ring-2 ring-inset ring-teal-400/70 sm:aspect-[4/3] sm:p-5 lg:aspect-[9/10] lg:rounded-[1.25rem]">
            <span className="absolute inset-0 -z-10">
              <Photo image={world.image} sizes="(min-width: 1024px) 18vw, 50vw" />
              <span className="absolute inset-0 bg-gradient-to-b from-white/85 via-white/0 via-35% to-lagoon-800/90" />
            </span>
            {world.logo.src ? <span className="relative block h-8 w-full max-w-32 sm:h-11 sm:max-w-44"><Photo image={{ src: world.logo.src, alt: "" }} sizes="176px" className="!object-contain" /></span> : null}
            <span className="mt-auto block font-display text-xl leading-tight sm:text-3xl">{world.title}</span>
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

      {/* One opening statement beside two photographs. */}
      <section className="bg-white py-16 sm:py-24 lg:py-32">
        <div className="shell grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <Reveal>
            {home.intro.eyebrow ? <p className="eyebrow">{home.intro.eyebrow}</p> : null}
            <p className="mt-5 font-display text-[clamp(2rem,4.2vw,3.75rem)] leading-[1.15] text-navy-800">{home.intro.title}</p>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-slate">{home.intro.text}</p>
            {home.intro.link ? <Link href={routes.about} className="text-link mt-8 text-navy-800">{home.intro.link}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
          </Reveal>
          <div className="grid grid-cols-2 gap-3 lg:gap-4">
            <Reveal kind="wipe" className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-foam lg:rounded-[1.75rem]"><Photo image={home.intro.image} sizes="(min-width: 1024px) 28vw, 45vw" /></Reveal>
            <Reveal kind="wipe" delay={200} className="relative mt-10 aspect-[3/4] overflow-hidden rounded-2xl bg-foam lg:mt-20 lg:rounded-[1.75rem]"><Photo image={home.intro.image2} sizes="(min-width: 1024px) 28vw, 45vw" /></Reveal>
          </div>
        </div>
      </section>

      {home.destinations.items.length ? (
        <section id="destinations" className="bg-ice py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow={home.destinations.eyebrow} title={home.destinations.title} intro={home.destinations.intro} />
            <RailCards items={home.destinations.items} label={home.destinations.title} href={(item) => hrefByTitle(content, item.title)} />
          </div>
        </section>
      ) : null}

      {/* Why us: the reasons on a photograph across the whole width, framed like the opening photograph. Darker on the text side. */}
      <section className="bg-white p-2.5 sm:p-4 lg:p-5">
          <div className="frame relative isolate overflow-hidden bg-lagoon-900 text-white">
            {home.why.image.src ? (
              <div className="absolute inset-0 -z-10">
                <Photo image={home.why.image} sizes="100vw" />
                <div className="absolute inset-0 bg-lagoon-900/70 lg:bg-transparent lg:bg-gradient-to-l lg:from-lagoon-900/95 lg:via-lagoon-900/75 lg:via-50% lg:to-lagoon-900/10" />
              </div>
            ) : null}
            <div className="max-w-3xl px-5 py-9 sm:px-12 sm:py-16 lg:px-16 lg:py-20">
              <Reveal>
                {home.why.eyebrow ? <p className="eyebrow on-dark">{home.why.eyebrow}</p> : null}
                <h2 className="mt-2 text-[clamp(1.9rem,4vw,3.25rem)] leading-[1.08] text-white sm:mt-3">{home.why.title}</h2>
                <p className="mt-3 text-base leading-relaxed text-white/85 sm:mt-4 sm:text-lg lg:text-xl">{home.why.text}</p>
              </Reveal>
              {home.why.points.length ? (
                <ul className="mt-5 grid gap-x-8 gap-y-2.5 sm:mt-7 sm:grid-cols-2 sm:gap-y-3">
                  {home.why.points.map((point, index) => (
                    <li key={index}>
                      <Reveal delay={(index % 2) * 80} className="flex items-start gap-2.5 text-base leading-snug text-white sm:gap-3 sm:text-lg">
                        <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-teal-400 text-lagoon-900 sm:mt-0.5 sm:size-7"><Check className="size-3.5 sm:size-4" strokeWidth={3} aria-hidden="true" /></span>
                        {point}
                      </Reveal>
                    </li>
                  ))}
                </ul>
              ) : null}
              {home.why.button ? <Link href={routes.about} className="btn btn-light mt-6 sm:mt-8">{home.why.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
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

      <Faq faq={home.faq} whatsapp={whatsappHref(settings.contact)} />
      <CtaBand cta={home.cta} />
    </>
  );
}
