import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { BrandIcon, Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import type { ImageValue } from "@/lib/content/fields";
import type { SiteContent } from "@/lib/content/model";
import { contactHref, routes } from "@/lib/links";

const two = (index: number) => String(index + 1).padStart(2, "0");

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
export function PageHero({ hero, logo, children }: { hero: HeroContent; logo?: ImageValue; children?: ReactNode }) {
  return (
    <section className="relative isolate flex min-h-[86svh] flex-col justify-end bg-navy-900 pt-20 text-white">
      <div className="absolute inset-0 -z-10">
        <Photo image={hero.image} sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-950/55 to-navy-950/10 lg:via-navy-950/30" />
      </div>
      <div className="shell pb-14 pt-24 lg:pb-20">
        {logo?.src ? <div className="hero-rise relative mb-8 h-20 w-64 sm:h-24 sm:w-80"><Photo image={logo} sizes="320px" className="!object-contain object-right" /></div> : null}
        {hero.eyebrow && !logo?.src ? <p className="eyebrow on-dark hero-rise">{hero.eyebrow}</p> : null}
        <h1 className="hero-rise mt-4 max-w-4xl text-[clamp(2.6rem,6.2vw,5.5rem)] font-medium leading-[1.05]" style={{ "--delay": "100ms" } as CSSProperties}>{hero.title}</h1>
        <div className="mt-7 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          {hero.subtitle ? <p className="hero-rise max-w-2xl text-xl leading-relaxed text-white/85 sm:text-2xl" style={{ "--delay": "200ms" } as CSSProperties}>{hero.subtitle}</p> : <span />}
          {children ? <div className="hero-rise flex flex-wrap items-center gap-4 lg:justify-end" style={{ "--delay": "300ms" } as CSSProperties}>{children}</div> : null}
        </div>
      </div>
    </section>
  );
}

/** A pause in the middle of a page: a person to talk to, for visitors who are not sure yet. */
export function AdvisorBand({ title, text, whatsappHref, phone, tel }: { title: string; text: string; whatsappHref: string; phone: string; tel: string }) {
  return (
    <section className="bg-white">
      <div className="shell">
        <Reveal className="grid items-center gap-8 border-y border-navy-800/20 py-12 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 className="text-[clamp(1.9rem,3.6vw,2.75rem)] font-medium text-navy-800">{title}</h2>
            <p className="mt-3 max-w-xl text-xl leading-relaxed text-slate">{text}</p>
          </div>
          <div className="flex flex-wrap gap-4 lg:justify-end">
            {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp"><BrandIcon name="whatsapp" className="size-5" />שלחו לנו וואטסאפ</a> : null}
            {tel ? <a href={tel} className="btn btn-outline"><span dir="ltr">{phone}</span></a> : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** The extra services, as a plain list of rows rather than cards. */
export function ServicesGrid({ services }: { services: SiteContent["services"] }) {
  if (!services.items.length) return null;
  return (
    <section className="bg-ice py-24">
      <div className="shell">
        <SectionHeading eyebrow="מה אפשר לסגור איתנו" title={services.title} intro={services.intro} />
        <ul className="mt-12 grid border-t border-navy-800/20 md:grid-cols-2 md:gap-x-16">
          {services.items.map((item, index) => (
            <li key={index} className="border-b border-navy-800/20">
              <Reveal delay={(index % 2) * 80}>
                <Link href={contactHref(item.title)} className="group flex items-center gap-5 py-6">
                  <Icon name={item.icon} className="size-8 shrink-0 text-teal-600" />
                  <span className="flex-1">
                    <span className="block font-display text-2xl font-medium text-navy-800">{item.title}</span>
                    <span className="mt-0.5 block leading-relaxed text-slate">{item.text}</span>
                  </span>
                  <ArrowLeft className="size-6 shrink-0 text-navy-800 opacity-30 transition-[opacity,transform] duration-300 group-hover:-translate-x-2 group-hover:opacity-100" aria-hidden="true" />
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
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
              <span className="text-sm font-bold tabular-nums text-teal-700">{two(index)}</span>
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
    <section className="bg-white py-24">
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.6fr]">
        <Reveal>
          <p className="eyebrow">טוב לדעת</p>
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

export function CtaBand({ cta, whatsappHref }: { cta: { title: string; text: string; button: string }; whatsappHref: string }) {
  return (
    <section className="metal">
      <div className="shell grid items-end gap-10 py-20 lg:grid-cols-[1.5fr_1fr] lg:py-28">
        <Reveal>
          <h2 className="text-[clamp(2.3rem,5.4vw,4.5rem)] font-medium text-white">{cta.title}</h2>
          {cta.text ? <p className="mt-5 max-w-xl text-xl text-white/80">{cta.text}</p> : null}
        </Reveal>
        <Reveal delay={120} className="flex flex-wrap gap-4 lg:justify-end">
          {cta.button ? <Link href={routes.contact} className="btn btn-light">{cta.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link> : null}
          {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><BrandIcon name="whatsapp" className="size-5" />וואטסאפ</a> : null}
        </Reveal>
      </div>
    </section>
  );
}
