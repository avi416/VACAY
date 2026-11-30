import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ClipboardList, MessageCircle, Plane, Plus, type LucideIcon } from "lucide-react";
import { BrandIcon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { Rail } from "@/components/ui/Rail";
import { PreviewList } from "@/components/ui/PreviewList";
import { Reveal } from "@/components/ui/Reveal";
import type { ImageValue } from "@/lib/content/fields";
import type { SiteContent } from "@/lib/content/model";
import { detailHref } from "@/lib/details";
import { routes } from "@/lib/links";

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

/** Hero for the inner pages: the photograph fills the screen and the words sit at its foot. */
export function PageHero({ hero, logo, children, compact = false }: { hero: HeroContent; logo?: ImageValue; children?: ReactNode; compact?: boolean }) {
  return (
    <section className={`relative isolate flex flex-col justify-end bg-navy-900 pt-20 text-white ${compact ? "min-h-[48svh] lg:min-h-[70svh]" : "min-h-[86svh]"}`}>
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Photo image={hero.image} sizes="100vw" priority className="slide-drift" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-950/55 to-navy-950/10 lg:via-navy-950/30" />
      </div>
      <div className="shell pb-14 pt-24 lg:pb-20">
        {logo?.src ? <div className="hero-rise relative mb-8 h-20 w-64 sm:h-24 sm:w-80"><Photo image={logo} sizes="320px" className="!object-contain object-right" /></div> : null}
        {hero.eyebrow && !logo?.src ? <p className="eyebrow on-dark hero-rise">{hero.eyebrow}</p> : null}
        <h1 className="hero-rise mt-4 max-w-5xl text-[clamp(2.9rem,7.6vw,7.25rem)] leading-[1]" style={{ "--delay": "100ms" } as CSSProperties}>{hero.title}</h1>
        <div className="mt-7 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          {hero.subtitle ? <p className="hero-rise max-w-2xl text-xl leading-relaxed text-white/85 sm:text-2xl" style={{ "--delay": "200ms" } as CSSProperties}>{hero.subtitle}</p> : <span />}
          {children ? <div className="hero-rise flex flex-wrap items-center gap-4 lg:justify-end" style={{ "--delay": "300ms" } as CSSProperties}>{children}</div> : null}
        </div>
      </div>
    </section>
  );
}

/** A pause in the middle of a page: a person to talk to, for visitors who are not sure yet. */
export function AdvisorBand({ title, text, button, whatsappHref, phone, tel }: { title: string; text: string; button: string; whatsappHref: string; phone: string; tel: string }) {
  return (
    <section className="bg-white">
      <div className="shell">
        <Reveal className="grid items-center gap-8 border-y border-navy-800/20 py-12 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 className="text-[clamp(1.9rem,3.6vw,2.75rem)] font-medium text-navy-800">{title}</h2>
            <p className="mt-3 max-w-xl text-xl leading-relaxed text-slate">{text}</p>
          </div>
          <div className="flex flex-wrap gap-4 lg:justify-end">
            {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp"><BrandIcon name="whatsapp" className="size-5" />{button}</a> : null}
            {tel ? <a href={tel} className="btn btn-outline"><span dir="ltr">{phone}</span></a> : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** The extra services: large rows, and on a desktop the photograph of the hovered row floats by the pointer. */
export function ServicesGrid({ services }: { services: SiteContent["services"] }) {
  if (!services.items.length) return null;
  return (
    <section className="bg-ice py-16 sm:py-24 lg:py-32">
      <div className="shell">
        <SectionHeading eyebrow={services.eyebrow} title={services.title} intro={services.intro} />
        <div className="mt-14">
          <PreviewList rows={services.items.map((item) => ({ title: item.title, text: item.text, image: item.image, icon: item.icon, href: detailHref(routes.services, item) }))} />
        </div>
      </div>
    </section>
  );
}

type Card = { title: string; text: string; image: ImageValue };

/** Photographs with a caption underneath, like a magazine spread. `href` makes the whole card a link. */
export function PhotoCards<T extends Card>({ items, columns = 3, href }: { items: T[]; columns?: 2 | 3 | 4; href?: (item: T) => string }) {
  const grid = columns === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <ul className={`mt-12 grid gap-x-6 gap-y-12 ${grid}`}>
      {items.map((item, index) => {
        const body = (
          <>
            <span className={`relative block overflow-hidden rounded-sm bg-foam ${columns === 3 && index % 3 === 1 ? "aspect-[4/5] lg:mt-12" : "aspect-[4/5]"}`}><Photo image={item.image} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" /></span>
            <span className="mt-4 flex items-baseline gap-3 border-t border-navy-800/20 pt-4">
              <span className="flex-1">
                <span className="block font-display text-2xl font-medium text-navy-800 sm:text-3xl">{item.title}</span>
                {item.text ? <span className="mt-1 block text-lg leading-snug text-slate">{item.text}</span> : null}
              </span>
              {href ? <ArrowLeft className="size-5 shrink-0 self-center text-navy-800 opacity-30 transition-[opacity,transform] duration-300 group-hover:-translate-x-1.5 group-hover:opacity-100" aria-hidden="true" /> : null}
            </span>
          </>
        );
        return (
          <li key={index}>
            <Reveal delay={(index % columns) * 80}>
              {href ? <Link href={href(item)} className="card-zoom group block">{body}</Link> : <div className="card-zoom group">{body}</div>}
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}

export function Faq({ faq }: { faq: SiteContent["home"]["faq"] }) {
  if (!faq.items.length) return null;
  return (
    <section id="faq" className="scroll-mt-24 bg-white py-16 sm:py-24">
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.6fr]">
        <Reveal>
          {faq.eyebrow ? <p className="eyebrow">{faq.eyebrow}</p> : null}
          <h2 className="mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] font-medium text-navy-800">{faq.title}</h2>
        </Reveal>
        <div className="border-t border-navy-800/20">
          {faq.items.map((item, index) => (
            <details key={index} className="group border-b border-navy-800/20">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-display text-xl font-medium text-navy-800 sm:text-2xl [&::-webkit-details-marker]:hidden">
                {item.question}
                <Plus className="size-6 shrink-0 text-teal-600 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="max-w-2xl whitespace-pre-line pb-7 text-lg leading-relaxed text-slate">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CtaBand({ cta }: { cta: { title: string; text: string; button: string; image: ImageValue } }) {
  const image = cta.image;
  return (
    <section className="metal relative isolate overflow-hidden">
      {image.src ? (
        <div className="absolute inset-0 -z-10">
          <Photo image={{ src: image.src, alt: "" }} sizes="100vw" />
          <div className="absolute inset-0 bg-navy-950/75" />
        </div>
      ) : null}
      <div className="shell py-28 lg:py-40">
        <Reveal>
          <h2 className="max-w-5xl text-[clamp(2.6rem,7vw,6.5rem)] leading-[1.02] text-white">{cta.title}</h2>
          <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-6">
            {cta.button ? <Link href={routes.contact} className="btn btn-light">{cta.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
            {cta.text ? <p className="max-w-md text-xl text-white/80">{cta.text}</p> : null}
          </div>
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
      <Heading className="mt-4 max-w-5xl text-[clamp(2.4rem,6vw,5.5rem)] leading-[1.03] text-navy-800">{title}</Heading>
      {text ? <p className="mt-6 max-w-2xl text-xl leading-relaxed text-slate sm:text-2xl">{text}</p> : null}
    </Reveal>
  );
}

/** Photographs in mixed sizes: the first one large, the sixth a wide band. */
export function Mosaic<T extends Card>({ items, href }: { items: T[]; href: (item: T) => string }) {
  return (
    <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:mt-14 lg:auto-rows-[20rem] lg:grid-cols-4 lg:gap-4">
      {items.map((item, index) => {
        const place = index % 6;
        const large = place === 0;
        const span = large ? "lg:col-span-2 lg:row-span-2" : place === 5 ? "lg:col-span-4" : "";
        return (
          <li key={index} className={span}>
            <Reveal delay={(index % 4) * 80} className="h-full">
              <Link href={href(item)} className="card-zoom group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-sm bg-navy-800 p-4 text-white lg:aspect-auto lg:h-full lg:p-6">
                <span className="absolute inset-0 -z-10">
                  <Photo image={item.image} sizes={large || place === 5 ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"} />
                  <span className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/15 to-transparent" />
                </span>
                <span className={`block font-display text-2xl leading-tight ${large ? "lg:text-7xl lg:leading-none" : "lg:text-4xl lg:leading-none"}`}>{item.title}</span>
                {item.text ? <span className={`mt-3 hidden max-w-md leading-snug text-white/85 lg:block ${large ? "text-xl" : "text-lg"}`}>{item.text}</span> : null}
                <ArrowLeft className="absolute end-6 top-6 size-6 opacity-0 transition-[opacity,transform] duration-300 group-hover:-translate-x-1 group-hover:opacity-100" aria-hidden="true" />
              </Link>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}

/** Tall numbered cards in a sideways carousel. */
/** Phones and tablets: two even columns of photo tiles, everything visible at a glance. Desktop: a carousel of tall cards. */
export function RailCards<T extends Card>({ items, href, label }: { items: T[]; href: (item: T) => string; label: string }) {
  return (
    <div className="mt-10 lg:mt-14">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:hidden">
        {items.map((item, index) => (
          <li key={index}>
            <Link href={href(item)} className="card-zoom group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-sm bg-navy-800 p-4 text-white">
              <span className="absolute inset-0 -z-10">
                <Photo image={item.image} sizes="(min-width: 640px) 33vw, 50vw" />
                <span className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent" />
              </span>
              <span className="block font-display text-2xl leading-tight">{item.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="hidden lg:block">
        <Rail label={label}>
          {items.map((item, index) => (
            <li key={index} className={`w-[25rem] shrink-0 snap-start ${index % 2 ? "mt-16" : ""}`}>
              <Link href={href(item)} className="card-zoom group block">
                <span className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-foam">
                  <Photo image={item.image} sizes="400px" />
                  <span className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-6 font-display text-5xl text-white">{item.title}</span>
                </span>
                <span className="mt-4 flex items-center justify-between gap-4 text-lg text-slate">{item.text}<ArrowLeft className="size-5 shrink-0 text-navy-800 opacity-40 transition-[opacity,transform] duration-300 group-hover:-translate-x-1.5 group-hover:opacity-100" aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </Rail>
      </div>
    </div>
  );
}

const stepIcons: LucideIcon[] = [MessageCircle, ClipboardList, Plane];

/** How it works: three panels joined by a dotted flight path, over a darkened photograph. */
export function ProcessSteps({ eyebrow, title, intro, steps, stepLabel, image }: { eyebrow: string; title: string; intro?: string; steps: { title: string; text: string }[]; stepLabel: string; image?: ImageValue }) {
  if (!steps.length) return null;
  return (
    <section className="metal relative isolate overflow-hidden py-16 sm:py-24 lg:py-32">
      {image?.src ? (
        <div className="absolute inset-0 -z-10">
          <Photo image={{ src: image.src, alt: "" }} sizes="100vw" />
          <div className="absolute inset-0 bg-navy-950/85" />
        </div>
      ) : null}
      <div className="shell">
        <SectionHeading eyebrow={eyebrow} title={title} intro={intro} dark />
        <ol className="swipe relative mt-12 grid gap-x-6 gap-y-16 pt-10 lg:mt-16 lg:grid-cols-3 lg:pt-0">
          <li aria-hidden="true" className="absolute inset-x-[12%] top-10 hidden border-t-2 border-dashed border-teal-300/50 lg:block" />
          {steps.map((step, index) => {
            const Glyph = stepIcons[index % stepIcons.length];
            return (
              <li key={index} className="relative pt-10 lg:pt-0">
                <Reveal delay={index * 140} className="h-full">
                  <span className="relative z-10 mx-auto grid size-20 place-items-center rounded-full bg-teal-500 text-navy-950 shadow-[0_0_0_10px_rgb(2_29_48/0.9)]"><Glyph className="size-9" strokeWidth={1.6} aria-hidden="true" /></span>
                  <div className="-mt-10 h-full rounded-sm border border-white/15 bg-white/[0.07] px-7 pb-9 pt-16 text-center backdrop-blur-sm">
                    <span className="text-sm font-semibold tracking-widest text-teal-300">{stepLabel} {index + 1}</span>
                    <h3 className="mt-2 text-4xl text-white">{step.title}</h3>
                    <p className="mt-4 text-lg leading-relaxed text-white/80">{step.text}</p>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
