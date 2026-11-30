import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft, Plane } from "lucide-react";
import { CtaBand, Faq, ProcessSteps, SectionHeading, ServicesGrid } from "@/components/sections/shared";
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
  const slides = [home.hero.image, ...home.hero.slides];
  const form = home.hero.form;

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
          <text fill="currentColor" direction="ltr" fontSize="15" fontFamily="var(--font-body-face)"><textPath href="#badge-circle" textLength="478" lengthAdjust="spacing">{home.hero.badge}</textPath></text>
          <path fill="currentColor" d="M100 76l6.5 17.5L124 100l-17.5 6.5L100 124l-6.5-17.5L76 100l17.5-6.5z" />
        </svg>

        <div className="shell pb-8 pt-32 sm:pb-10 sm:pt-40">
          {home.hero.eyebrow ? <p className="eyebrow on-dark hero-rise">{home.hero.eyebrow}</p> : null}
          <h1 className="hero-rise mt-5 max-w-5xl text-[clamp(2.75rem,7.4vw,7rem)] leading-[1.02]" style={{ "--delay": "120ms" } as CSSProperties}>{home.hero.title}</h1>
          {home.hero.subtitle ? <p className="hero-rise mt-8 max-w-xl text-xl leading-relaxed text-white/85 sm:text-2xl" style={{ "--delay": "260ms" } as CSSProperties}>{home.hero.subtitle}</p> : null}
        </div>

        {/* A plain GET form: works without JavaScript and hands the answers to the contact page. */}
        <div className="shell pb-24 lg:pb-16">
          <form action={routes.contact} className="hero-rise grid max-w-4xl grid-cols-[1fr_auto] bg-white text-navy-800 shadow-[0_30px_70px_-30px_rgb(2_20_33/0.7)] sm:grid-cols-[1.3fr_1fr_0.8fr_auto]" style={{ "--delay": "420ms" } as CSSProperties}>
            <label className="px-5 py-3.5 sm:border-e sm:border-navy-800/10 sm:px-6 sm:py-4"><span className="block text-sm font-bold text-teal-700">{form.where}</span><input name="topic" type="text" maxLength={80} placeholder={form.wherePlaceholder} className={field} /></label>
            <label className="hidden border-e border-navy-800/10 px-6 py-4 sm:block"><span className="block text-sm font-bold text-teal-700">{form.when}</span><input name="dates" type="text" maxLength={60} placeholder={form.whenPlaceholder} className={field} /></label>
            <label className="hidden border-e border-navy-800/10 px-6 py-4 sm:block"><span className="block text-sm font-bold text-teal-700">{form.travelers}</span><input name="travelers" type="text" inputMode="numeric" maxLength={3} placeholder="2" className={field} /></label>
            <button type="submit" className="btn btn-primary !min-h-full !rounded-none !px-5 sm:!px-8">{form.button}<ArrowLeft className="size-5" aria-hidden="true" /></button>
          </form>
        </div>
      </section>

      {/* Statement beside a small collage, then the promises in a turquoise band. */}
      <section className="bg-ice py-16 sm:py-24 lg:py-32">
        <div className="shell grid items-center gap-14 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <Reveal>
            {home.intro.eyebrow ? <p className="eyebrow">{home.intro.eyebrow}</p> : null}
            <p className="mt-6 font-display text-[clamp(2.1rem,4.6vw,4.25rem)] leading-[1.12] text-navy-800">{home.intro.title}</p>
            <p className="mt-7 max-w-xl text-xl leading-relaxed text-slate">{home.intro.text}</p>
            <Link href={routes.about} className="text-link mt-8 text-navy-800">{home.intro.link}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
          </Reveal>
          <div className="relative mx-auto w-full max-w-lg pb-14 ps-12">
            <Reveal kind="wipe" className="relative aspect-[4/5] overflow-hidden rounded-t-full bg-foam"><Photo image={home.intro.image} sizes="(min-width: 1024px) 34vw, 80vw" /></Reveal>
            <Reveal kind="wipe" delay={220} className="absolute bottom-0 start-0 aspect-square w-[46%] overflow-hidden rounded-full bg-foam ring-8 ring-ice"><Photo image={home.intro.image2} sizes="(min-width: 1024px) 16vw, 38vw" /></Reveal>
            <span aria-hidden="true" className="absolute -end-3 top-10 grid size-20 place-items-center rounded-full bg-teal-500 text-white shadow-card"><Plane className="size-9 -rotate-45" strokeWidth={1.5} /></span>
          </div>
        </div>
      </section>

      {/* Two worlds: panels that widen under the pointer. */}
      <section aria-label={`${home.worlds.vacations.title}, ${home.worlds.cruises.title}`} className="flex flex-col bg-navy-950 lg:h-[88svh] lg:flex-row">
        {worlds.map((world) => (
          <Link key={world.href} href={world.href} className="world-panel group relative isolate flex min-h-[58svh] flex-1 flex-col justify-end overflow-hidden p-[var(--gutter)] pb-10 text-white lg:min-h-0 lg:pb-16">
            <span className="absolute inset-0 -z-10">
              <Photo image={world.image} sizes="(min-width: 1024px) 60vw, 100vw" className="transition-transform duration-[1400ms] ease-out group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/25 to-navy-950/15 transition-opacity duration-700 group-hover:opacity-80" />
            </span>
            {world.logo.src ? <span className="relative mb-auto mt-8 block h-12 w-44 lg:mt-28 lg:h-16 lg:w-60"><Photo image={{ src: world.logo.src, alt: "" }} sizes="240px" className="!object-contain object-right" /></span> : null}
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
            <SectionHeading eyebrow={home.destinations.eyebrow} title={home.destinations.title} intro={home.destinations.intro} />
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
        <div className="shell grid gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:gap-24 lg:py-32">
          {/* Phones: words and reasons first, then one wide photograph. Desktop: two photographs pinned beside the reasons. */}
          <div className="relative order-last lg:order-none lg:sticky lg:top-28 lg:self-start lg:pb-16 lg:pe-16">
            <Reveal kind="wipe" className="relative aspect-[16/10] overflow-hidden rounded-sm bg-navy-900 lg:aspect-[4/5]"><Photo image={home.why.image} sizes="(min-width: 1024px) 42vw, 90vw" /></Reveal>
            <Reveal kind="wipe" delay={250} className="absolute bottom-0 end-0 hidden aspect-[4/3] w-[52%] overflow-hidden rounded-sm bg-navy-900 ring-8 ring-navy-800 lg:block"><Photo image={home.why.image2} sizes="22vw" /></Reveal>
            <p aria-hidden="true" className="absolute start-0 top-8 hidden font-display text-[clamp(4rem,9vw,8rem)] leading-none text-white/10 [writing-mode:vertical-rl] lg:block">VACAY</p>
          </div>
          <div>
            <Reveal>
              {home.why.eyebrow ? <p className="eyebrow on-dark">{home.why.eyebrow}</p> : null}
              <h2 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[1.05] text-white">{home.why.title}</h2>
              <p className="mt-6 text-lg leading-relaxed text-white/80 sm:text-2xl lg:mt-8">{home.why.text}</p>
            </Reveal>
            {home.why.points.length ? (
              <ul className="mt-8 grid grid-cols-2 gap-3 lg:mt-14 lg:block">
                {home.why.points.map((point, index) => (
                  <li key={index}>
                    <Reveal className="flex h-full flex-col gap-3 rounded-sm bg-white/[0.07] p-4 ring-1 ring-white/15 lg:grid lg:grid-cols-[auto_1fr] lg:items-baseline lg:gap-6 lg:rounded-none lg:border-t lg:border-white/20 lg:bg-transparent lg:p-0 lg:py-9 lg:ring-0">
                      <span className="font-display text-2xl leading-none text-teal-300 lg:text-5xl">{two(index)}</span>
                      <span className="text-base leading-snug text-white lg:font-display lg:text-3xl">{point}</span>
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

      <ProcessSteps eyebrow={home.process.eyebrow} title={home.process.title} intro={home.process.intro} steps={home.process.steps} stepLabel={home.process.stepLabel} image={home.process.image} />

      {home.testimonials.items.length ? (
        <section className="bg-ice py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow={home.testimonials.eyebrow} title={home.testimonials.title} />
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
      <CtaBand cta={home.cta} />
    </>
  );
}
