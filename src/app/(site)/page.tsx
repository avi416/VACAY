import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft } from "lucide-react";
import { CtaBand, Faq, SectionHeading, ServicesGrid } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { Rail } from "@/components/ui/Rail";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { hrefByTitle } from "@/lib/details";
import { routes, whatsappHref } from "@/lib/links";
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
    { ...home.worlds.vacations, href: routes.vacations, logo: settings.brand.logo },
    { ...home.worlds.cruises, href: routes.cruises, logo: settings.brand.logoCruises },
  ];

  return (
    <>
      <section className="bg-ice pt-20">
        <div className="shell grid gap-12 pb-16 pt-12 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:pb-24 lg:pt-16">
          <div>
            {home.hero.eyebrow ? <p className="eyebrow hero-rise">{home.hero.eyebrow}</p> : null}
            <h1 className="hero-rise mt-4 text-[clamp(2.9rem,7vw,6rem)] font-medium leading-[1.02] text-navy-800" style={{ "--delay": "100ms" } as CSSProperties}>{home.hero.title}</h1>
            {home.hero.subtitle ? <p className="hero-rise mt-7 max-w-xl text-xl leading-relaxed text-slate sm:text-2xl" style={{ "--delay": "200ms" } as CSSProperties}>{home.hero.subtitle}</p> : null}

            {/* A plain GET form: works without JavaScript and hands the answers to the contact page. */}
            <form action={routes.contact} className="hero-rise mt-10 grid max-w-2xl rounded-md bg-white shadow-card ring-1 ring-navy-800/10 sm:grid-cols-[1.3fr_1fr_0.8fr_auto]" style={{ "--delay": "300ms" } as CSSProperties}>
              <label className="border-b border-navy-800/10 px-5 py-3.5 sm:border-b-0 sm:border-e"><span className="block text-sm font-bold text-teal-700">לאן?</span><input name="topic" type="text" maxLength={80} placeholder="יוון, קרוז, סקי…" className={field} /></label>
              <label className="border-b border-navy-800/10 px-5 py-3.5 sm:border-b-0 sm:border-e"><span className="block text-sm font-bold text-teal-700">מתי?</span><input name="dates" type="text" maxLength={60} placeholder="אוגוסט" className={field} /></label>
              <label className="border-b border-navy-800/10 px-5 py-3.5 sm:border-b-0 sm:border-e"><span className="block text-sm font-bold text-teal-700">נוסעים</span><input name="travelers" type="text" inputMode="numeric" maxLength={3} placeholder="2" className={field} /></label>
              <button type="submit" className="btn btn-primary m-2">קבלו הצעה<ArrowLeft className="size-5" aria-hidden="true" /></button>
            </form>

            <div className="hero-rise mt-8 flex flex-wrap gap-x-8 gap-y-2 text-navy-800" style={{ "--delay": "400ms" } as CSSProperties}>
              {home.hero.primaryButton ? <Link href={routes.vacations} className="text-link">{home.hero.primaryButton}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
              {home.hero.secondaryButton ? <Link href={routes.cruises} className="text-link">{home.hero.secondaryButton}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
            </div>
          </div>

          <div className="hero-rise relative pb-10 ps-8 sm:ps-14" style={{ "--delay": "200ms" } as CSSProperties}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-foam"><Photo image={home.hero.image} sizes="(min-width: 1024px) 42vw, 90vw" priority /></div>
            <div className="absolute bottom-0 start-0 aspect-[4/3] w-[46%] overflow-hidden rounded-sm bg-foam ring-8 ring-ice"><Photo image={home.worlds.vacations.image} sizes="(min-width: 1024px) 20vw, 42vw" priority /></div>
          </div>
        </div>

        {home.trust.length ? (
          <div className="border-t border-navy-800/15">
            <ul className="shell grid grid-cols-2 lg:grid-cols-4">
              {home.trust.map((item, index) => (
                <li key={index} className="flex items-baseline gap-3 py-6 lg:py-8">
                  <span className="text-sm font-bold tabular-nums text-teal-700">{two(index)}</span>
                  <span className="font-display text-xl font-medium leading-tight text-navy-800 sm:text-2xl">{item.title}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="bg-white py-24">
        <div className="shell">
          <SectionHeading eyebrow="מאיפה מתחילים" title={home.worlds.title} />
          <div className="mt-14 grid gap-20">
            {worlds.map((world, index) => (
              <Reveal key={world.href}>
                <Link href={world.href} className="card-zoom group grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
                  <span className={`relative block aspect-[16/10] overflow-hidden rounded-sm bg-foam lg:col-span-7 ${index % 2 ? "lg:order-2" : ""}`}><Photo image={world.image} sizes="(min-width: 1024px) 58vw, 100vw" /></span>
                  <span className="block lg:col-span-5">
                    {world.logo.src ? <span className="relative mb-6 block h-14 w-52"><Photo image={{ src: world.logo.src, alt: "" }} sizes="208px" className="!object-contain object-right" /></span> : null}
                    <span className="block font-display text-5xl font-medium text-navy-800 sm:text-6xl">{world.title}</span>
                    <span className="mt-4 block max-w-md text-xl leading-relaxed text-slate">{world.text}</span>
                    {world.button ? <span className="text-link mt-7 text-navy-800">{world.button}<ArrowLeft className="size-5" aria-hidden="true" /></span> : null}
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <ServicesGrid services={services} />

      {home.destinations.items.length ? (
        <section className="bg-white py-24">
          <div className="shell">
            <SectionHeading eyebrow="יעדים נבחרים" title={home.destinations.title} intro={home.destinations.intro} />
            <div className="mt-12">
              <Rail label={home.destinations.title}>
                {home.destinations.items.map((item, index) => (
                  <li key={index} className="w-[78vw] shrink-0 snap-start sm:w-[24rem]">
                    <Link href={hrefByTitle(content, item.title)} className="card-zoom group block">
                      <span className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-foam">
                        <Photo image={item.image} sizes="(min-width: 640px) 384px, 78vw" />
                        <span className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" />
                        <span className="absolute inset-x-0 bottom-0 p-6 font-display text-4xl text-white">{item.title}</span>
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

      <section className="metal on-dark py-24">
        <div className="shell grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal className="relative pe-6 pt-6">
            <div aria-hidden="true" className="absolute end-0 top-0 h-[85%] w-[85%] border border-teal-300/60" />
            <div className="relative aspect-[5/4] overflow-hidden rounded-sm bg-navy-900"><Photo image={home.why.image} sizes="(min-width: 1024px) 45vw, 100vw" /></div>
          </Reveal>
          <div>
            <Reveal>
              <p className="eyebrow on-dark">למה אנחנו</p>
              <h2 className="mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] font-medium text-white">{home.why.title}</h2>
              <p className="mt-6 text-xl leading-relaxed text-white/80">{home.why.text}</p>
            </Reveal>
            {home.why.points.length ? (
              <ul className="mt-8 border-t border-white/20">
                {home.why.points.map((point, index) => (
                  <li key={index} className="flex items-baseline gap-4 border-b border-white/20 py-4 text-lg text-white"><span className="text-sm font-bold tabular-nums text-teal-300">{two(index)}</span>{point}</li>
                ))}
              </ul>
            ) : null}
            {home.why.button ? <Link href={routes.contact} className="btn btn-light mt-10">{home.why.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
          </div>
        </div>
      </section>

      {home.process.steps.length ? (
        <section className="bg-ice py-24">
          <div className="shell">
            <SectionHeading eyebrow="התהליך" title={home.process.title} intro={home.process.intro} />
            <ol className="mt-14 grid gap-10 lg:grid-cols-3 lg:gap-14">
              {home.process.steps.map((step, index) => (
                <li key={index}>
                  <Reveal delay={index * 100} className="border-t-2 border-navy-800 pt-6">
                    <span aria-hidden="true" className="block font-display text-7xl font-medium leading-none text-teal-500">{index + 1}</span>
                    <h3 className="mt-5 text-3xl font-medium text-navy-800">{step.title}</h3>
                    <p className="mt-3 text-lg leading-relaxed text-slate">{step.text}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {home.testimonials.items.length ? (
        <section className="bg-white py-24">
          <div className="shell">
            <SectionHeading eyebrow="המלצות" title={home.testimonials.title} />
            <ul className="mt-12 grid gap-x-14 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {home.testimonials.items.map((item, index) => (
                <li key={index}>
                  <Reveal delay={(index % 3) * 80} className="border-t-2 border-navy-800 pt-6">
                    <blockquote className="font-display text-2xl leading-snug text-navy-800">״{item.text}״</blockquote>
                    <p className="mt-5 font-bold text-ink">{item.name}</p>
                    {item.trip ? <p className="text-slate">{item.trip}</p> : null}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <Faq faq={home.faq} />
      <CtaBand cta={home.cta} whatsappHref={whatsappHref(settings.contact)} />
    </>
  );
}
