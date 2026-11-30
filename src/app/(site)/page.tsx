import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft } from "lucide-react";
import { CtaBand, Faq, SectionHeading, ServicesGrid } from "@/components/sections/shared";
import { HeroSlides } from "@/components/ui/HeroSlides";
import { Marquee } from "@/components/ui/Marquee";
import { Photo } from "@/components/ui/Photo";
import { Rail } from "@/components/ui/Rail";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { hrefByTitle } from "@/lib/details";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.home.seo, routes.home);
}

const two = (index: number) => String(index + 1).padStart(2, "0");
const field = "block w-full border-0 bg-transparent p-0 text-lg font-semibold text-navy-800 placeholder:font-normal placeholder:text-slate/60 focus:outline-none focus:ring-0";

export default async function HomePage() {
  const content = await getContent();
  const { home, services, settings } = content;
  const worlds = [
    { ...home.worlds.vacations, href: routes.vacations, logo: settings.brand.logoLight },
    { ...home.worlds.cruises, href: routes.cruises, logo: settings.brand.logoCruisesLight },
  ];
  const slides = [home.hero.image, home.worlds.vacations.image, ...home.destinations.items.slice(1, 3).map((item) => item.image)];

  return (
    <>
      {/* Opening: changing photographs, one large line of type, and the trip question docked on the edge. */}
      <section className="relative isolate flex min-h-[100svh] flex-col justify-end bg-navy-950 text-white">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <HeroSlides images={slides} />
          <div className="absolute inset-0 bg-navy-950/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/25 to-navy-950/55" />
        </div>

        <svg aria-hidden="true" viewBox="0 0 200 200" className="spin-slow absolute end-[var(--gutter)] top-32 hidden size-36 text-white/90 lg:block">
          <defs><path id="badge-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs>
          <text fill="currentColor" direction="ltr" fontSize="15" fontFamily="var(--font-body-face)"><textPath href="#badge-circle" textLength="478" lengthAdjust="spacing">VACAY · TRAVEL · CRUISES · HOLIDAYS ·</textPath></text>
          <path fill="currentColor" d="M100 76l6.5 17.5L124 100l-17.5 6.5L100 124l-6.5-17.5L76 100l17.5-6.5z" />
        </svg>

        <div className="shell pb-10 pt-40">
          {home.hero.eyebrow ? <p className="eyebrow on-dark hero-rise">{home.hero.eyebrow}</p> : null}
          <h1 className="hero-rise mt-5 max-w-5xl text-[clamp(3.1rem,9.2vw,8.75rem)] leading-[0.98]" style={{ "--delay": "120ms" } as CSSProperties}>{home.hero.title}</h1>
          {home.hero.subtitle ? <p className="hero-rise mt-8 max-w-xl text-xl leading-relaxed text-white/85 sm:text-2xl" style={{ "--delay": "260ms" } as CSSProperties}>{home.hero.subtitle}</p> : null}
        </div>

        {/* A plain GET form: works without JavaScript and hands the answers to the contact page. */}
        <div className="shell pb-12 lg:pb-16">
          <form action={routes.contact} className="hero-rise grid max-w-4xl bg-white text-navy-800 shadow-[0_30px_70px_-30px_rgb(2_20_33/0.7)] sm:grid-cols-[1.3fr_1fr_0.8fr_auto]" style={{ "--delay": "420ms" } as CSSProperties}>
            <label className="border-b border-navy-800/10 px-6 py-4 sm:border-b-0 sm:border-e"><span className="block text-sm font-bold text-teal-700">לאן?</span><input name="topic" type="text" maxLength={80} placeholder="יוון, קרוז, סקי…" className={field} /></label>
            <label className="border-b border-navy-800/10 px-6 py-4 sm:border-b-0 sm:border-e"><span className="block text-sm font-bold text-teal-700">מתי?</span><input name="dates" type="text" maxLength={60} placeholder="אוגוסט" className={field} /></label>
            <label className="border-b border-navy-800/10 px-6 py-4 sm:border-b-0 sm:border-e"><span className="block text-sm font-bold text-teal-700">נוסעים</span><input name="travelers" type="text" inputMode="numeric" maxLength={3} placeholder="2" className={field} /></label>
            <button type="submit" className="btn btn-primary !min-h-full !rounded-none px-8">קבלו הצעה<ArrowLeft className="size-5" aria-hidden="true" /></button>
          </form>
        </div>
      </section>

      {/* Statement */}
      <section className="bg-ice py-24 lg:py-32">
        <div className="shell">
          <Reveal>
            <p className="eyebrow">VACAY</p>
            <p className="mt-6 max-w-6xl font-display text-[clamp(2.1rem,5vw,4.75rem)] leading-[1.12] text-navy-800">{home.worlds.title}</p>
          </Reveal>
          {home.trust.length ? (
            <ul className="mt-16 grid grid-cols-2 gap-x-8 lg:grid-cols-4">
              {home.trust.map((item, index) => (
                <li key={index}>
                  <Reveal delay={index * 90} className="border-t border-navy-800/30 py-5">
                    <span className="block text-sm font-semibold tabular-nums text-teal-700">{two(index)}</span>
                    <span className="mt-2 block font-display text-2xl leading-tight text-navy-800 sm:text-3xl">{item.title}</span>
                  </Reveal>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      {/* Two worlds: panels that widen under the pointer. */}
      <section aria-label={home.worlds.title} className="flex flex-col bg-navy-950 lg:h-[88svh] lg:flex-row">
        {worlds.map((world) => (
          <Link key={world.href} href={world.href} className="world-panel group relative isolate flex min-h-[70svh] flex-1 flex-col justify-end overflow-hidden p-[var(--gutter)] text-white lg:min-h-0 lg:pb-16">
            <span className="absolute inset-0 -z-10">
              <Photo image={world.image} sizes="(min-width: 1024px) 60vw, 100vw" className="transition-transform duration-[1400ms] ease-out group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/25 to-navy-950/15 transition-opacity duration-700 group-hover:opacity-80" />
            </span>
            {world.logo.src ? <span className="relative mb-auto mt-24 block h-14 w-52 lg:mt-28 lg:h-16 lg:w-60"><Photo image={{ src: world.logo.src, alt: "" }} sizes="240px" className="!object-contain object-right" /></span> : null}
            <span className="block font-display text-[clamp(3rem,6.5vw,6rem)] leading-none">{world.title}</span>
            <span className="mt-5 block max-w-md text-xl leading-relaxed text-white/85">{world.text}</span>
            {world.button ? <span className="text-link on-dark mt-7 self-start">{world.button}<ArrowLeft className="size-5" aria-hidden="true" /></span> : null}
          </Link>
        ))}
      </section>

      <Marquee words={home.destinations.items.map((item) => item.title)} />

      {home.destinations.items.length ? (
        <section className="bg-white pb-24 pt-10 lg:pb-32">
          <div className="shell">
            <SectionHeading eyebrow="יעדים נבחרים" title={home.destinations.title} intro={home.destinations.intro} />
            <div className="mt-14">
              <Rail label={home.destinations.title}>
                {home.destinations.items.map((item, index) => (
                  <li key={index} className={`w-[78vw] shrink-0 snap-start sm:w-[25rem] ${index % 2 ? "lg:mt-16" : ""}`}>
                    <Link href={hrefByTitle(content, item.title)} className="card-zoom group block">
                      <span className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-foam">
                        <Photo image={item.image} sizes="(min-width: 640px) 400px, 78vw" />
                        <span className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" />
                        <span className="absolute start-5 top-5 text-sm font-semibold tabular-nums text-white">{two(index)}</span>
                        <span className="absolute inset-x-0 bottom-0 p-6 font-display text-4xl text-white sm:text-5xl">{item.title}</span>
                      </span>
                      <span className="mt-4 flex items-center justify-between gap-4 text-lg text-slate">{item.text}<ArrowLeft className="size-5 shrink-0 text-navy-800 opacity-40 transition-[opacity,transform] duration-300 group-hover:-translate-x-1.5 group-hover:opacity-100" aria-hidden="true" /></span>
                    </Link>
                  </li>
                ))}
              </Rail>
            </div>
          </div>
        </section>
      ) : null}

      {/* Why: the photograph stays in place while the reasons scroll past it. */}
      <section className="metal on-dark">
        <div className="shell grid gap-14 py-24 lg:grid-cols-2 lg:gap-24 lg:py-32">
          <div className="relative pb-16 pe-10 lg:sticky lg:top-28 lg:self-start lg:pe-16">
            <Reveal kind="wipe" className="relative aspect-[4/5] overflow-hidden rounded-sm bg-navy-900"><Photo image={home.why.image} sizes="(min-width: 1024px) 42vw, 90vw" /></Reveal>
            <Reveal kind="wipe" delay={250} className="absolute bottom-0 end-0 aspect-[4/3] w-[52%] overflow-hidden rounded-sm bg-navy-900 ring-8 ring-navy-800"><Photo image={home.worlds.cruises.image} sizes="(min-width: 1024px) 22vw, 48vw" /></Reveal>
            <p aria-hidden="true" className="absolute start-0 top-8 hidden font-display text-[clamp(4rem,9vw,8rem)] leading-none text-white/10 [writing-mode:vertical-rl] lg:block">VACAY</p>
          </div>
          <div>
            <Reveal>
              <p className="eyebrow on-dark">למה אנחנו</p>
              <h2 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[1.05] text-white">{home.why.title}</h2>
              <p className="mt-8 text-xl leading-relaxed text-white/80 sm:text-2xl">{home.why.text}</p>
            </Reveal>
            {home.why.points.length ? (
              <ul className="mt-14">
                {home.why.points.map((point, index) => (
                  <li key={index}>
                    <Reveal className="grid grid-cols-[auto_1fr] items-baseline gap-6 border-t border-white/20 py-9">
                      <span className="font-display text-5xl leading-none text-teal-300">{two(index)}</span>
                      <span className="font-display text-2xl leading-snug text-white sm:text-3xl">{point}</span>
                    </Reveal>
                  </li>
                ))}
              </ul>
            ) : null}
            {home.why.button ? <Link href={routes.about} className="btn btn-light mt-6">{home.why.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
          </div>
        </div>
      </section>

      <ServicesGrid services={services} />

      {home.process.steps.length ? (
        <section className="bg-white py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow="התהליך" title={home.process.title} intro={home.process.intro} />
            <ol className="mt-16 grid gap-12 lg:grid-cols-3 lg:gap-0">
              {home.process.steps.map((step, index) => (
                <li key={index} className="lg:border-e lg:border-navy-800/15 lg:px-10 lg:first:ps-0 lg:last:border-e-0">
                  <Reveal delay={index * 120}>
                    <span aria-hidden="true" className="outline-text block font-display text-[7.5rem] leading-none">{index + 1}</span>
                    <h3 className="mt-6 text-4xl text-navy-800">{step.title}</h3>
                    <p className="mt-4 text-lg leading-relaxed text-slate">{step.text}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {home.testimonials.items.length ? (
        <section className="bg-ice py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow="המלצות" title={home.testimonials.title} />
            <ul className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {home.testimonials.items.map((item, index) => (
                <li key={index}>
                  <Reveal delay={(index % 3) * 80} className="border-t border-navy-800/30 pt-7">
                    <blockquote className="font-display text-3xl leading-snug text-navy-800">״{item.text}״</blockquote>
                    <p className="mt-6 font-bold text-ink">{item.name}</p>
                    {item.trip ? <p className="text-slate">{item.trip}</p> : null}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <Faq faq={home.faq} />
      <CtaBand cta={home.cta} image={home.worlds.cruises.image} />
    </>
  );
}
