import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, Check, ClipboardList, Headset, MessageCircle, Phone, Plane, Plus, type LucideIcon } from "lucide-react";
import { HeroFrame } from "@/components/layout/HeroFrame";
import { BrandIcon, Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import type { ImageValue } from "@/lib/content/fields";
import { getContent } from "@/lib/content/get";
import type { IconName, SiteContent } from "@/lib/content/model";
import { detailHref } from "@/lib/details";
import { navLinks, routes } from "@/lib/links";

/** A section heading: centred, in navy with a steel sheen, a short line under it. */
export function SectionHeading({ eyebrow, title, intro, dark = false }: { eyebrow?: string; title: string; intro?: string; dark?: boolean }) {
  if (!title && !intro) return null;
  return (
    <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
      {eyebrow ? <p className={`eyebrow ${dark ? "on-dark" : ""}`}>{eyebrow}</p> : null}
      {title ? <h2 className={`mt-2 text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.1] ${dark ? "text-white" : "text-metal"}`}>{title}</h2> : null}
      {intro ? <p className={`mt-3 text-base leading-relaxed sm:text-lg ${dark ? "text-white/80" : "text-slate"}`}>{intro}</p> : null}
    </Reveal>
  );
}

type HeroContent = { eyebrow?: string; title: string; subtitle: string; image: ImageValue };

/** Hero for the inner pages: the page's photograph in the same white frame as the home page, the words at its foot. */
export async function PageHero({ hero, logo, children, compact = false, corner, cornerWidth }: { hero: HeroContent; logo?: ImageValue; children?: ReactNode; compact?: boolean; corner?: ReactNode; cornerWidth?: string }) {
  const content = await getContent();
  const { brand } = content.settings;
  return (
    <HeroFrame images={[hero.image]} logo={brand.logo} brandName={brand.name} links={navLinks(content)} searchLabel={content.ui.search.button} short={compact} corner={corner} cornerWidth={cornerWidth}>
      {logo?.src ? <div className="hero-rise relative mb-5 h-14 w-48 sm:h-20 sm:w-64"><Photo image={logo} sizes="256px" tone={false} className="!object-contain object-right" /></div> : null}
      {hero.eyebrow && !logo?.src ? <p className="eyebrow on-dark hero-rise">{hero.eyebrow}</p> : null}
      <h1 className="hero-rise mt-3 max-w-4xl text-[clamp(2.6rem,6.2vw,6rem)] leading-[1.02]" style={{ "--delay": "100ms" } as CSSProperties}>{hero.title}</h1>
      {hero.subtitle ? <p className="hero-rise mt-4 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-2xl" style={{ "--delay": "200ms" } as CSSProperties}>{hero.subtitle}</p> : null}
      {children ? <div className="hero-rise mt-7 flex flex-wrap items-center gap-4" style={{ "--delay": "300ms" } as CSSProperties}>{children}</div> : null}
    </HeroFrame>
  );
}

/** A lighter opening for some inner pages: a pale panel with the title, and the photograph beside it. The white menu bar stays on top. */
export function PanelHero({ title, subtitle, image, logo }: { title: string; subtitle?: string; image?: ImageValue; logo?: ImageValue }) {
  return (
    <section className="bg-white pb-4 pt-24 sm:pt-28 lg:pt-32">
      <div className="shell">
        <div className="mx-auto grid max-w-6xl items-center gap-6 rounded-[1.5rem] bg-mint p-6 shadow-[0_12px_24px_rgb(1_50_80/0.18)] sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12 lg:rounded-[1.75rem] lg:p-12">
          <div className="text-center lg:text-start">
            <h1 className="hero-rise text-metal text-[clamp(2.4rem,5vw,4rem)] leading-[1.08]">{title}</h1>
            {subtitle ? <p className="hero-rise mt-3 text-lg leading-relaxed text-slate sm:text-xl" style={{ "--delay": "120ms" } as CSSProperties}>{subtitle}</p> : null}
            {logo?.src ? <div className="relative mx-auto mt-6 h-14 w-52 sm:h-16 sm:w-60 lg:mx-0"><Photo image={logo} sizes="240px" tone={false} className="!object-contain lg:object-right" /></div> : null}
          </div>
          {image?.src ? (
            <div className="hero-rise relative mx-auto aspect-[16/9] w-full max-w-md overflow-hidden rounded-2xl lg:max-w-none" style={{ "--delay": "200ms" } as CSSProperties}>
              <Photo image={image} sizes="(min-width: 1024px) 26rem, 90vw" priority />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** A pause in the middle of a page: someone to talk to, for visitors who are not sure yet. Short on a phone, with two large buttons side by side. */
export function AdvisorBand({ title, text, button, whatsappHref, phone, tel }: { title: string; text: string; button: string; whatsappHref: string; phone: string; tel: string }) {
  return (
    <section className="bg-white py-8 sm:py-12">
      <div className="shell">
        <Reveal className="rounded-2xl bg-gradient-to-l from-mint-200 via-mint to-mint p-5 ring-1 ring-teal-500/20 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:rounded-[1.75rem] lg:px-12 lg:py-10">
          <div className="flex items-start gap-4 sm:items-center sm:gap-5">
            <span className="hidden size-14 shrink-0 place-items-center rounded-full bg-white text-teal-600 shadow-[0_8px_20px_-12px_rgb(2_50_81/0.6)] sm:grid"><Headset className="size-6" strokeWidth={1.8} aria-hidden="true" /></span>
            <div>
              <h2 className="text-metal text-[1.65rem] leading-tight sm:text-3xl lg:text-[2.25rem]">{title}</h2>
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
    <section className="bg-white py-16 sm:py-24">
      <div className="shell">
        <SectionHeading eyebrow={services.eyebrow} title={services.title} intro={services.intro} />
        <RailCards items={services.items} href={(item) => detailHref(routes.services, item)} />
      </div>
    </section>
  );
}

type Card = { title: string; text: string; image: ImageValue };

/** Why us and the common questions side by side on a wide screen, one after the other on a phone. */
export function WhyAndFaq({ why, faq, whatsapp }: { why: SiteContent["home"]["why"]; faq: SiteContent["home"]["faq"]; whatsapp?: string }) {
  const more = Boolean(faq.moreTitle || faq.moreText);
  if (!why.title && !faq.items.length) return null;
  const heading = "text-metal mt-2 text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.1]";
  return (
    <section id="faq" className="faq scroll-mt-24 bg-white py-16 sm:py-24">
      <div className="shell grid items-start gap-14 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:gap-20">
        {why.title ? (
          <Reveal className="text-center xl:text-start">
            {why.eyebrow ? <p className="eyebrow">{why.eyebrow}</p> : null}
            <h2 className={heading}>{why.title}</h2>
            {why.text ? <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate sm:text-lg xl:mx-0">{why.text}</p> : null}
            {why.points.length ? (
              <ul className="mx-auto mt-6 grid max-w-xl gap-3 text-start xl:mx-0">
                {why.points.map((point, index) => (
                  <li key={index} className="flex items-start gap-3 text-base leading-snug text-navy-800 sm:text-lg">
                    <span className="mt-px grid size-7 shrink-0 place-items-center rounded-full bg-[#05979b] text-white"><Check className="size-4" strokeWidth={3} aria-hidden="true" /></span>
                    {point}
                  </li>
                ))}
              </ul>
            ) : null}
            {why.button ? <Link href={routes.contact} className="btn btn-primary group mt-8">{why.button}<ArrowLeft className="size-5 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" /></Link> : null}
          </Reveal>
        ) : null}

        {faq.items.length ? (
          <div>
            <Reveal className="text-center xl:text-start">
              {faq.eyebrow ? <p className="eyebrow">{faq.eyebrow}</p> : null}
              <h2 className={heading}>{faq.title}</h2>
            </Reveal>
            <div className="mt-6 border-t border-teal-500/50">
              {faq.items.map((item, index) => (
                <details key={index} className="group border-b border-teal-500/50">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold text-navy-800 transition-colors hover:text-teal-700 sm:text-lg [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <Plus className="size-5 shrink-0 text-teal-600 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                  </summary>
                  <p className="whitespace-pre-line pb-5 text-base leading-relaxed text-slate sm:text-lg">{item.answer}</p>
                </details>
              ))}
            </div>
            {more ? (
              <div className="mt-6 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-start">
                <div>
                  {faq.moreTitle ? <h3 className="text-lg text-navy-800">{faq.moreTitle}</h3> : null}
                  {faq.moreText ? <p className="text-base text-slate">{faq.moreText}</p> : null}
                </div>
                {whatsapp && faq.moreButton ? (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer"
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 font-semibold text-navy-800 ring-1 ring-teal-500/60 transition-colors hover:bg-mint">
                    <BrandIcon name="whatsapp" className="size-5 text-[#128c4b]" />{faq.moreButton}
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** The values in one row with thin lines between them, a round pale plate behind each icon. Two by two on a phone. */
export function ValuesRow({ items, withText = false }: { items: { icon: IconName; title: string; text: string }[]; withText?: boolean }) {
  if (!items.length) return null;
  return (
    <ul style={{ "--n": Math.min(items.length, 6) } as CSSProperties}
      className="mx-auto grid max-w-6xl grid-cols-2 gap-y-8 [&>li]:border-teal-500/30 max-lg:[&>li:nth-child(odd)]:border-e lg:grid-cols-[repeat(var(--n),minmax(0,1fr))] lg:[&>li+li]:border-s">
      {items.map((item, index) => (
        <li key={index} className="px-3 sm:px-6">
          <Reveal delay={(index % 4) * 80} className="flex h-full flex-col items-center text-center">
            <span className="grid size-14 place-items-center rounded-full bg-mint text-teal-700"><Icon name={item.icon} className="size-6" /></span>
            <h3 className="mt-3 text-lg leading-tight text-navy-800 sm:text-xl">{item.title}</h3>
            {withText && item.text ? <p className="mt-1.5 text-sm leading-relaxed text-slate sm:text-base">{item.text}</p> : null}
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

/** A section's opening line: the same centred heading as every other section, with a short text under it. */
export function Statement({ eyebrow, title, text, as: Heading = "h2" }: { eyebrow: string; title: string; text?: string; as?: "h1" | "h2" }) {
  return (
    <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <Heading className="text-metal mt-2 text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.1]">{title}</Heading>
      {text ? <p className="mt-3 text-base leading-relaxed text-slate sm:text-lg">{text}</p> : null}
    </Reveal>
  );
}

/**
 * The one card style for every collection on the site (destinations, types, regions, services):
 * the photograph fills the card, with the name and a line of text on a deep blue band at its foot.
 * All in one row: columns side by side on a desktop, a swipeable row on phones and tablets.
 */
export function RailCards<T extends Card>({ items, href }: { items: T[]; href: (item: T) => string; label?: string }) {
  // Desktop: every card in one row of columns (up to six; more wrap to a second row of six).
  const columns = { "--cols": Math.max(1, Math.min(items.length, 6)) } as CSSProperties;
  return (
    // Phones and tablets: one row moved with a thumb, the next card peeking in. Room underneath for the card shadows.
    <ul style={columns} className="no-scrollbar -mx-[var(--gutter)] mt-8 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pb-5 lg:mx-0 lg:mt-10 lg:grid lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0">
      {items.map((item, index) => (
        <li key={index} className="w-[64%] max-w-72 shrink-0 snap-start sm:w-[38%] sm:max-w-none lg:w-auto">
          <Link href={href(item)} className="card-zoom group relative isolate flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[1.1rem] border border-[#05979b] bg-lagoon-800 text-white shadow-[0_8px_24px_rgb(1_50_80/0.12)]">
            <span className="absolute inset-0 -z-10"><Photo image={item.image} sizes="(min-width: 1024px) 18vw, (min-width: 640px) 38vw, 64vw" /></span>
            <span className="block bg-[linear-gradient(to_top,rgb(1_50_80/0.72)_0,rgb(1_50_80/0.72)_calc(100%-2rem),transparent_100%)] px-4 pb-4 pt-8">
              <span className="flex items-center justify-between gap-2 text-lg font-extrabold leading-tight">
                {item.title}
                <ArrowLeft className="size-5 shrink-0 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
              </span>
              {item.text ? <span className="mt-1.5 line-clamp-2 block text-[0.95rem] leading-snug text-white/90">{item.text}</span> : null}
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
      <Reveal className="text-center lg:text-start">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="text-metal mt-2 text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.1]">{title}</h2>
        {intro ? <p className="mt-3 text-lg leading-relaxed text-slate">{intro}</p> : null}
      </Reveal>
      {/* Phones: compact cards in one swipeable row, so the section stays short. Tablets: side by side. Desktop: a path down the column. */}
      <ol className="no-scrollbar -mx-[var(--gutter)] mt-6 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pb-1 md:mx-0 md:grid md:grid-cols-[repeat(var(--steps-n),minmax(0,1fr))] md:overflow-visible md:px-0 md:pb-0 lg:mt-10 lg:grid-cols-1 lg:gap-0" style={{ "--steps-n": steps.length } as CSSProperties}>
        {steps.map((step, index) => {
          const Glyph = stepIcons[index % stepIcons.length];
          return (
            <li key={index} className="w-[80%] shrink-0 snap-start sm:w-[55%] md:w-auto">
              <Reveal delay={index * 120} className="flex h-full gap-4 rounded-xl bg-mint p-4 lg:bg-transparent lg:p-0">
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
