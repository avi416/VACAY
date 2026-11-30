import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ClipboardList, MessageCircle, Plane, Plus, type LucideIcon } from "lucide-react";
import { HeroFrame } from "@/components/layout/HeroFrame";
import { BrandIcon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import type { ImageValue } from "@/lib/content/fields";
import { getContent } from "@/lib/content/get";
import type { SiteContent } from "@/lib/content/model";
import { detailHref } from "@/lib/details";
import { navLinks, routes } from "@/lib/links";

export function SectionHeading({ eyebrow, title, intro, dark = false }: { eyebrow?: string; title: string; intro?: string; dark?: boolean }) {
  if (!title && !intro) return null;
  return (
    <Reveal className="grid gap-x-16 gap-y-4 lg:grid-cols-[1.2fr_1fr] lg:items-end">
      <div>
        {eyebrow ? <p className={`eyebrow ${dark ? "on-dark" : ""}`}>{eyebrow}</p> : null}
        {title ? <h2 className={`mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] font-medium ${dark ? "text-white" : "text-navy-800"}`}>{title}</h2> : null}
      </div>
      {intro ? <p className={`text-xl leading-relaxed lg:pb-2 ${dark ? "text-white/80" : "text-slate"}`}>{intro}</p> : null}
    </Reveal>
  );
}

type HeroContent = { eyebrow: string; title: string; subtitle: string; image: ImageValue };

/** Hero for the inner pages: the page's photograph in the same white frame as the home page, the words at its foot. */
export async function PageHero({ hero, logo, children, compact = false }: { hero: HeroContent; logo?: ImageValue; children?: ReactNode; compact?: boolean }) {
  const content = await getContent();
  const { brand } = content.settings;
  return (
    <HeroFrame images={[hero.image]} logo={brand.logo} brandName={brand.name} links={navLinks(content)} searchLabel={content.ui.search.button} short={compact}>
      {logo?.src ? <div className="hero-rise relative mb-5 h-14 w-48 sm:h-20 sm:w-64"><Photo image={logo} sizes="256px" className="!object-contain object-right" /></div> : null}
      {hero.eyebrow && !logo?.src ? <p className="eyebrow on-dark hero-rise">{hero.eyebrow}</p> : null}
      <h1 className="hero-rise mt-3 max-w-4xl text-[clamp(2.6rem,6.2vw,6rem)] leading-[1.02]" style={{ "--delay": "100ms" } as CSSProperties}>{hero.title}</h1>
      {hero.subtitle ? <p className="hero-rise mt-5 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl" style={{ "--delay": "200ms" } as CSSProperties}>{hero.subtitle}</p> : null}
      {children ? <div className="hero-rise mt-7 flex flex-wrap items-center gap-4" style={{ "--delay": "300ms" } as CSSProperties}>{children}</div> : null}
    </HeroFrame>
  );
}

/** A pause in the middle of a page: a person to talk to, for visitors who are not sure yet. */
export function AdvisorBand({ title, text, button, whatsappHref, phone, tel }: { title: string; text: string; button: string; whatsappHref: string; phone: string; tel: string }) {
  return (
    <section className="bg-white py-10 sm:py-14">
      <div className="shell">
        <Reveal className="grid items-center gap-8 rounded-2xl bg-ice p-7 sm:p-10 lg:grid-cols-[1.5fr_1fr] lg:rounded-[1.75rem] lg:p-14">
          <div>
            <h2 className="text-[clamp(1.9rem,3.6vw,2.75rem)] font-medium text-navy-800">{title}</h2>
            <p className="mt-3 max-w-xl text-xl leading-relaxed text-slate">{text}</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp"><BrandIcon name="whatsapp" className="size-5" />{button}</a> : null}
            {tel ? <a href={tel} className="btn btn-outline"><span dir="ltr">{phone}</span></a> : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** The extra services, in the same photo cards as every other collection on the site. */
export function ServicesGrid({ services }: { services: SiteContent["services"] }) {
  if (!services.items.length) return null;
  return (
    <section className="bg-ice py-16 sm:py-24 lg:py-32">
      <div className="shell">
        <SectionHeading eyebrow={services.eyebrow} title={services.title} intro={services.intro} />
        <RailCards items={services.items} href={(item) => detailHref(routes.services, item)} />
      </div>
    </section>
  );
}

type Card = { title: string; text: string; image: ImageValue };

/** Questions in one white panel; under the heading on a desktop (after the questions on a phone), a quiet way to ask one that is not there. */
export function Faq({ faq, whatsapp }: { faq: SiteContent["home"]["faq"]; whatsapp?: string }) {
  if (!faq.items.length) return null;
  const more = Boolean(faq.moreTitle || faq.moreText);
  return (
    <section id="faq" className="faq scroll-mt-24 bg-ice py-16 sm:py-24 lg:py-28">
      <div className="shell grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16 xl:gap-x-24">
        <Reveal className="lg:col-start-1 lg:row-start-1">
          {faq.eyebrow ? <p className="eyebrow">{faq.eyebrow}</p> : null}
          <h2 className="mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] font-medium text-navy-800">{faq.title}</h2>
        </Reveal>

        <div className="divide-y divide-navy-800/10 rounded-2xl bg-white px-5 shadow-[0_24px_60px_-45px_rgb(2_50_81/0.45)] sm:px-9 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start lg:rounded-[1.75rem]">
          {faq.items.map((item, index) => (
            <details key={index} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-display text-xl font-medium text-navy-800 transition-colors hover:text-teal-700 group-open:text-teal-700 sm:py-7 sm:text-2xl [&::-webkit-details-marker]:hidden">
                {item.question}
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-navy-800/15 text-navy-800 transition-all duration-300 group-open:rotate-45 group-open:border-teal-500 group-open:bg-teal-500 group-open:text-white">
                  <Plus className="size-5" aria-hidden="true" />
                </span>
              </summary>
              <p className="max-w-3xl whitespace-pre-line pb-7 text-lg leading-relaxed text-slate">{item.answer}</p>
            </details>
          ))}
        </div>

        {more ? (
          <Reveal delay={120} className="border-t border-navy-800/15 pt-6 lg:col-start-1 lg:row-start-2 lg:self-start">
            {faq.moreTitle ? <h3 className="text-2xl text-navy-800">{faq.moreTitle}</h3> : null}
            {faq.moreText ? <p className="mt-1 text-lg leading-relaxed text-slate">{faq.moreText}</p> : null}
            {whatsapp && faq.moreButton ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer"
                className="group mt-5 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-white px-5 font-semibold text-navy-800 ring-1 ring-navy-800/10 transition-shadow hover:ring-[#128c4b]">
                <BrandIcon name="whatsapp" className="size-5 text-[#128c4b]" />{faq.moreButton}
                <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
              </a>
            ) : null}
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}

/** The closing invitation: a framed photograph like the opening one. */
export function CtaBand({ cta }: { cta: { title: string; text: string; button: string; image: ImageValue } }) {
  return (
    <section className="bg-white p-2.5 sm:p-4 lg:p-5">
      <div className="frame relative isolate overflow-hidden bg-navy-900 text-white">
        {cta.image.src ? (
          <div className="absolute inset-0 -z-10">
            <Photo image={{ src: cta.image.src, alt: "" }} sizes="100vw" />
            <div className="absolute inset-0 bg-navy-950/60" />
          </div>
        ) : null}
        <Reveal className="px-6 py-20 sm:px-12 sm:py-24 lg:px-20 lg:py-32">
          <h2 className="max-w-4xl text-[clamp(2.3rem,5.6vw,5rem)] leading-[1.05] text-white">{cta.title}</h2>
          {cta.text ? <p className="mt-6 max-w-xl text-xl leading-relaxed text-white/85">{cta.text}</p> : null}
          {cta.button ? <Link href={routes.contact} className="btn btn-light mt-9">{cta.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
        </Reveal>
      </div>
    </section>
  );
}

/** A large opening line for a section, with a short text beside it. */
export function Statement({ eyebrow, title, text, as: Heading = "h2" }: { eyebrow: string; title: string; text?: string; as?: "h1" | "h2" }) {
  return (
    <Reveal>
      <p className="eyebrow">{eyebrow}</p>
      <Heading className="mt-4 max-w-4xl text-[clamp(2.2rem,5vw,4.5rem)] leading-[1.05] text-navy-800">{title}</Heading>
      {text ? <p className="mt-6 max-w-2xl text-xl leading-relaxed text-slate">{text}</p> : null}
    </Reveal>
  );
}

const tile = "card-zoom group relative isolate flex flex-col justify-end overflow-hidden rounded-2xl bg-lagoon-800 p-4 text-white lg:rounded-[1.5rem]";
const shade = "absolute inset-0 bg-gradient-to-t from-lagoon-900/85 via-lagoon-900/10 to-transparent";

/**
 * The one card style for every collection on the site (destinations, types, regions, services):
 * a photograph with the name on it, all in one row: columns side by side on a desktop, a swipeable row on phones and tablets.
 */
export function RailCards<T extends Card>({ items, href }: { items: T[]; href: (item: T) => string; label?: string }) {
  // Desktop: every card in one row of columns (up to six; more wrap to a second row of six).
  const columns = { "--cols": Math.max(1, Math.min(items.length, 6)) } as CSSProperties;
  return (
    // Phones and tablets: one row moved with a thumb, the next card peeking in.
    <ul style={columns} className="no-scrollbar -mx-[var(--gutter)] mt-10 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pb-2 lg:mx-0 lg:mt-14 lg:grid lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0">
      {items.map((item, index) => (
        <li key={index} className="w-[72%] max-w-80 shrink-0 snap-start sm:w-[42%] sm:max-w-none lg:w-auto">
          <Link href={href(item)} className={`${tile} aspect-[4/5] lg:aspect-auto lg:h-[clamp(20rem,22vw,27rem)] lg:p-6`}>
            <span className="absolute inset-0 -z-10">
              <Photo image={item.image} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 42vw, 75vw" />
              <span className={shade} />
            </span>
            <span className="block font-display text-3xl leading-tight lg:text-[1.75rem] xl:text-3xl">{item.title}</span>
            {item.text ? <span className="mt-2 line-clamp-3 block text-base leading-snug text-white/85">{item.text}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const stepIcons: LucideIcon[] = [MessageCircle, ClipboardList, Plane];

/** How it works: the steps as a path on a photograph across the whole width, framed like the opening photograph. */
export function ProcessSteps({ eyebrow, title, intro, steps, stepLabel, image }: { eyebrow: string; title: string; intro?: string; steps: { title: string; text: string }[]; stepLabel: string; image?: ImageValue }) {
  if (!steps.length) return null;
  return (
    <section className="bg-white p-2.5 sm:p-4 lg:p-5">
      <div className="frame relative isolate overflow-hidden bg-lagoon-900 text-white">
        {image?.src ? (
          <div className="absolute inset-0 -z-10">
            <Photo image={{ src: image.src, alt: "" }} sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-lagoon-900/95 via-lagoon-900/75 to-lagoon-900/45" />
          </div>
        ) : null}
        <div className="px-5 py-9 sm:px-12 sm:py-16 md:text-center lg:px-16 lg:py-20">
          <Reveal>
            {eyebrow ? <p className="eyebrow on-dark">{eyebrow}</p> : null}
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.25rem)] font-medium text-white">{title}</h2>
            {intro ? <p className="mt-3 text-lg leading-relaxed text-white/85 md:mx-auto md:max-w-xl">{intro}</p> : null}
          </Reveal>
          {/* Phones: compact cards in one swipeable row, so the band stays short. Wider screens: the steps on a dashed path. */}
          <ol className="no-scrollbar relative -mx-5 mt-7 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 pb-1 sm:-mx-12 sm:scroll-px-12 sm:px-12 md:mx-auto md:mt-14 md:grid md:max-w-6xl md:grid-cols-[repeat(var(--steps-n),minmax(0,1fr))] md:gap-6 md:overflow-visible md:px-0 md:pb-0" style={{ "--steps-n": steps.length } as CSSProperties}>
            <span aria-hidden="true" className="absolute top-7 hidden border-t border-dashed border-white/40 md:block" style={{ insetInline: `calc(100% / ${steps.length} / 2)` }} />
            {steps.map((step, index) => {
              const Glyph = stepIcons[index % stepIcons.length];
              return (
                <li key={index} className="relative w-[78%] shrink-0 snap-start sm:w-[55%] md:w-auto">
                  <Reveal delay={index * 120} className="h-full rounded-2xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur-sm md:flex md:flex-col md:items-center md:bg-transparent md:p-0 md:ring-0 md:backdrop-blur-none">
                    <div className="flex items-center gap-3 md:block">
                      <span className="relative grid size-11 place-items-center rounded-full bg-white text-lagoon-800 shadow-[0_12px_30px_-10px_rgb(0_0_0/0.6)] ring-[6px] ring-white/10 md:size-14 md:ring-8">
                        <Glyph className="size-5 md:size-6" strokeWidth={1.8} aria-hidden="true" />
                      </span>
                      <p className="text-sm font-semibold text-gold-300 md:hidden">{stepLabel} {index + 1}</p>
                    </div>
                    <div className="mt-3 md:mt-6">
                      <p className="hidden text-sm font-semibold text-gold-300 md:block">{stepLabel} {index + 1}</p>
                      <h3 className="text-xl text-white md:mt-1 md:text-2xl lg:text-[1.75rem]">{step.title}</h3>
                      <p className="mt-1.5 text-base leading-relaxed text-white/80 md:mx-auto md:mt-2 md:max-w-xs lg:text-lg">{step.text}</p>
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
