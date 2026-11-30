import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ClipboardList, Headset, MessageCircle, Phone, Plane, Plus, type LucideIcon } from "lucide-react";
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
      {logo?.src ? <div className="hero-rise relative mb-5 h-14 w-48 sm:h-20 sm:w-64"><Photo image={logo} sizes="256px" tone={false} className="!object-contain object-right" /></div> : null}
      {hero.eyebrow && !logo?.src ? <p className="eyebrow on-dark hero-rise">{hero.eyebrow}</p> : null}
      <h1 className="hero-rise mt-3 max-w-4xl text-[clamp(2.6rem,6.2vw,6rem)] leading-[1.02]" style={{ "--delay": "100ms" } as CSSProperties}>{hero.title}</h1>
      {hero.subtitle ? <p className="hero-rise mt-5 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl" style={{ "--delay": "200ms" } as CSSProperties}>{hero.subtitle}</p> : null}
      {children ? <div className="hero-rise mt-7 flex flex-wrap items-center gap-4" style={{ "--delay": "300ms" } as CSSProperties}>{children}</div> : null}
    </HeroFrame>
  );
}

/** A pause in the middle of a page: someone to talk to, for visitors who are not sure yet. Short on a phone, with two large buttons side by side. */
export function AdvisorBand({ title, text, button, whatsappHref, phone, tel }: { title: string; text: string; button: string; whatsappHref: string; phone: string; tel: string }) {
  return (
    <section className="bg-white py-8 sm:py-12">
      <div className="shell">
        <Reveal className="rounded-2xl bg-gradient-to-l from-teal-100 via-ice to-ice p-5 ring-1 ring-navy-800/5 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:rounded-[1.75rem] lg:px-12 lg:py-10">
          <div className="flex items-start gap-4 sm:items-center sm:gap-5">
            <span className="hidden size-14 shrink-0 place-items-center rounded-full bg-white text-teal-600 shadow-[0_8px_20px_-12px_rgb(2_50_81/0.6)] sm:grid"><Headset className="size-6" strokeWidth={1.8} aria-hidden="true" /></span>
            <div>
              <h2 className="text-[1.65rem] font-medium leading-tight text-navy-800 sm:text-3xl lg:text-[2.25rem]">{title}</h2>
              {text ? <p className="mt-1.5 text-base leading-relaxed text-slate sm:text-lg">{text}</p> : null}
            </div>
          </div>
          {/* Phones: one wide WhatsApp button and a round call button beside it. Wider screens: both as full buttons. */}
          <div className="mt-5 flex gap-2.5 sm:mt-6 sm:gap-3 lg:mt-0 lg:shrink-0">
            {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp flex-1 whitespace-nowrap sm:flex-none"><BrandIcon name="whatsapp" className="size-5" />{button}</a> : null}
            {tel ? (
              <a href={tel} aria-label={phone} className="btn shrink-0 whitespace-nowrap bg-white !px-0 text-navy-800 ring-1 ring-navy-800/15 hover:bg-navy-800 hover:text-white max-sm:w-[3.25rem] sm:!px-6">
                <Phone className="size-5 sm:size-4" aria-hidden="true" /><span dir="ltr" className="hidden sm:inline">{phone}</span>
              </a>
            ) : null}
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

/**
 * The one card style for every collection on the site (destinations, types, regions, services):
 * the photograph bright and uncovered, with the name and a line of text under it, on a white card.
 * All in one row: columns side by side on a desktop, a swipeable row on phones and tablets.
 */
export function RailCards<T extends Card>({ items, href }: { items: T[]; href: (item: T) => string; label?: string }) {
  // Desktop: every card in one row of columns (up to six; more wrap to a second row of six).
  const columns = { "--cols": Math.max(1, Math.min(items.length, 6)) } as CSSProperties;
  return (
    // Phones and tablets: one row moved with a thumb, the next card peeking in. Room underneath for the card shadows.
    <ul style={columns} className="no-scrollbar -mx-[var(--gutter)] mt-10 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pb-5 lg:mx-0 lg:mt-14 lg:grid lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0">
      {items.map((item, index) => (
        <li key={index} className="w-[72%] max-w-80 shrink-0 snap-start sm:w-[42%] sm:max-w-none lg:w-auto">
          <Link href={href(item)} className="card-zoom group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_24px_-16px_rgb(2_50_81/0.45)] ring-1 ring-navy-800/[0.06] transition-shadow duration-300 hover:shadow-[0_18px_34px_-18px_rgb(2_50_81/0.5)] lg:rounded-[1.5rem]">
            <span className="relative block aspect-[4/3] overflow-hidden bg-foam lg:aspect-auto lg:h-[clamp(13rem,16vw,19rem)]">
              <Photo image={item.image} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 42vw, 75vw" />
            </span>
            <span className="flex flex-1 flex-col p-4 lg:p-5">
              <span className="flex items-start justify-between gap-3">
                <span className="font-display text-xl leading-tight text-navy-800 xl:text-2xl">{item.title}</span>
                <ChevronLeft className="mt-0.5 size-5 shrink-0 text-teal-600 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
              </span>
              {item.text ? <span className="mt-1.5 line-clamp-2 block text-[0.95rem] leading-snug text-slate">{item.text}</span> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * A section with a bright, uncovered photograph beside the text, never under it.
 * Desktop: the text and the photograph side by side. Phones and tablets: a short strip of the photograph above the text.
 */
export function PhotoBand({ image, background = "bg-white", children }: { image?: ImageValue; background?: string; children: ReactNode }) {
  return (
    <section className={`${background} py-12 sm:py-20 lg:py-28`}>
      <div className="shell grid grid-cols-[minmax(0,1fr)] gap-6 sm:gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 xl:gap-20">
        <div className="min-w-0 self-center">{children}</div>
        {image?.src ? (
          <Reveal kind="wipe" className="relative order-first h-48 overflow-hidden rounded-2xl bg-foam sm:h-72 lg:order-none lg:h-auto lg:min-h-[30rem] lg:rounded-[1.75rem]">
            <Photo image={image} sizes="(min-width: 1024px) 45vw, 100vw" />
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}

const stepIcons: LucideIcon[] = [MessageCircle, ClipboardList, Plane];

/** How it works: the steps beside a bright photograph. */
export function ProcessSteps({ eyebrow, title, intro, steps, stepLabel, image }: { eyebrow: string; title: string; intro?: string; steps: { title: string; text: string }[]; stepLabel: string; image?: ImageValue }) {
  if (!steps.length) return null;
  return (
    <PhotoBand image={image?.src ? { src: image.src, alt: "" } : undefined}>
      <Reveal>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-3 text-[clamp(2rem,4vw,3.25rem)] font-medium text-navy-800">{title}</h2>
        {intro ? <p className="mt-3 text-lg leading-relaxed text-slate">{intro}</p> : null}
      </Reveal>
      {/* Phones: compact cards in one swipeable row, so the section stays short. Tablets: side by side. Desktop: a path down the column. */}
      <ol className="no-scrollbar -mx-[var(--gutter)] mt-6 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pb-1 md:mx-0 md:grid md:grid-cols-[repeat(var(--steps-n),minmax(0,1fr))] md:overflow-visible md:px-0 md:pb-0 lg:mt-10 lg:grid-cols-1 lg:gap-0" style={{ "--steps-n": steps.length } as CSSProperties}>
        {steps.map((step, index) => {
          const Glyph = stepIcons[index % stepIcons.length];
          return (
            <li key={index} className="w-[80%] shrink-0 snap-start sm:w-[55%] md:w-auto">
              <Reveal delay={index * 120} className="flex h-full gap-4 rounded-xl bg-ice p-4 lg:bg-transparent lg:p-0">
                <div className="flex shrink-0 flex-col items-center">
                  <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-teal-600 text-white shadow-[0_10px_24px_-10px_rgb(6_106_114/0.7)] lg:size-14">
                    <Glyph className="size-5 lg:size-6" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  {index < steps.length - 1 ? <span aria-hidden="true" className="my-2 hidden flex-1 border-s-2 border-dashed border-teal-500/30 lg:block" /> : null}
                </div>
                <div className={index < steps.length - 1 ? "lg:pb-8" : ""}>
                  <p className="text-sm font-semibold text-gold-700">{stepLabel} {index + 1}</p>
                  <h3 className="mt-0.5 text-xl text-navy-800 lg:text-2xl">{step.title}</h3>
                  <p className="mt-1 text-base leading-relaxed text-slate lg:text-lg">{step.text}</p>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ol>
    </PhotoBand>
  );
}
