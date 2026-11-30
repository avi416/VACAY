import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ClipboardList, MessageCircle, Plane, Plus, type LucideIcon } from "lucide-react";
import { HeroFrame } from "@/components/layout/HeroFrame";
import { BrandIcon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { PreviewList } from "@/components/ui/PreviewList";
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
export async function PageHero({ hero, logo, children, compact = false, top = false }: { hero: HeroContent; logo?: ImageValue; children?: ReactNode; compact?: boolean; top?: boolean }) {
  const content = await getContent();
  const { brand } = content.settings;
  return (
    <HeroFrame images={[hero.image]} logo={brand.logo} brandName={brand.name} links={navLinks(content)} searchLabel={content.ui.search.button} short={compact} top={top}>
      {logo?.src ? <div className="hero-rise relative mb-5 h-14 w-48 sm:h-20 sm:w-64"><Photo image={logo} sizes="256px" className="!object-contain object-right" /></div> : null}
      {hero.eyebrow && !logo?.src ? <p className="eyebrow on-dark hero-rise">{hero.eyebrow}</p> : null}
      <h1 className={`hero-rise mt-3 max-w-4xl leading-[1.02] ${top ? "text-[clamp(2.4rem,5vw,4.75rem)]" : "text-[clamp(2.6rem,6.2vw,6rem)]"}`} style={{ "--delay": "100ms" } as CSSProperties}>{hero.title}</h1>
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

/** The extra services as rows with a photograph. */
export function ServicesGrid({ services }: { services: SiteContent["services"] }) {
  if (!services.items.length) return null;
  return (
    <section className="bg-ice py-16 sm:py-24 lg:py-32">
      <div className="shell">
        <SectionHeading eyebrow={services.eyebrow} title={services.title} intro={services.intro} />
        <div className="mt-12 lg:mt-14">
          <PreviewList rows={services.items.map((item) => ({ title: item.title, text: item.text, image: item.image, icon: item.icon, href: detailHref(routes.services, item) }))} />
        </div>
      </div>
    </section>
  );
}

type Card = { title: string; text: string; image: ImageValue };

export function Faq({ faq }: { faq: SiteContent["home"]["faq"] }) {
  if (!faq.items.length) return null;
  return (
    <section id="faq" className="scroll-mt-24 bg-ice py-16 sm:py-24 lg:py-32">
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.6fr]">
        <Reveal>
          {faq.eyebrow ? <p className="eyebrow">{faq.eyebrow}</p> : null}
          <h2 className="mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] font-medium text-navy-800">{faq.title}</h2>
        </Reveal>
        <div className="grid content-start gap-3">
          {faq.items.map((item, index) => (
            <details key={index} className="group rounded-2xl bg-white px-6 sm:px-8">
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

const tile = "card-zoom group relative isolate flex flex-col justify-end overflow-hidden rounded-2xl bg-navy-800 p-4 text-white lg:rounded-[1.5rem]";
const shade = "absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent";

/** Photographs in mixed sizes on a desktop (the first one large, the sixth a wide band); two even columns on a phone. */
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
              <Link href={href(item)} className={`${tile} aspect-[4/5] lg:aspect-auto lg:h-full lg:p-7`}>
                <span className="absolute inset-0 -z-10">
                  <Photo image={item.image} sizes={large || place === 5 ? "(min-width: 1024px) 60vw, 50vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"} />
                  <span className={shade} />
                </span>
                <span className={`block font-display text-2xl leading-tight ${large ? "lg:text-6xl lg:leading-none" : "lg:text-4xl lg:leading-none"}`}>{item.title}</span>
                {item.text ? <span className={`mt-3 hidden max-w-md leading-snug text-white/85 lg:block ${large ? "text-xl" : "text-lg"}`}>{item.text}</span> : null}
              </Link>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}

/** Even photo tiles: two columns on a phone, three from a tablet up. */
export function RailCards<T extends Card>({ items, href }: { items: T[]; href: (item: T) => string; label?: string }) {
  return (
    // Phones: one row moved with a thumb, the next card peeking in. Wider screens: a grid of three.
    <ul className="no-scrollbar -mx-[var(--gutter)] mt-10 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:mt-14 lg:gap-5">
      {items.map((item, index) => (
        <li key={index} className="w-[72%] max-w-80 shrink-0 snap-start sm:w-auto sm:max-w-none">
          <Link href={href(item)} className={`${tile} aspect-[4/5] lg:aspect-[5/4] lg:p-7`}>
            <span className="absolute inset-0 -z-10">
              <Photo image={item.image} sizes="(min-width: 640px) 33vw, 75vw" />
              <span className={shade} />
            </span>
            <span className="block font-display text-3xl leading-tight sm:text-2xl lg:text-4xl">{item.title}</span>
            {item.text ? <span className="mt-2 block text-base leading-snug text-white/85 sm:hidden lg:block lg:text-lg">{item.text}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const stepIcons: LucideIcon[] = [MessageCircle, ClipboardList, Plane];

/** How it works: three steps in a column beside a photograph. */
export function ProcessSteps({ eyebrow, title, intro, steps, stepLabel, image }: { eyebrow: string; title: string; intro?: string; steps: { title: string; text: string }[]; stepLabel: string; image?: ImageValue }) {
  if (!steps.length) return null;
  return (
    <section className="bg-white py-16 sm:py-24 lg:py-32">
      <div className={`shell grid gap-12 lg:items-center lg:gap-20 ${image?.src ? "lg:grid-cols-[1.1fr_1fr]" : ""}`}>
        <div>
          <Reveal>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h2 className="mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] font-medium text-navy-800">{title}</h2>
            {intro ? <p className="mt-4 max-w-xl text-xl leading-relaxed text-slate">{intro}</p> : null}
          </Reveal>
          <ol className="mt-10 grid gap-8 lg:mt-12">
            {steps.map((step, index) => {
              const Glyph = stepIcons[index % stepIcons.length];
              return (
                <li key={index}>
                  <Reveal delay={index * 120} className="grid grid-cols-[auto_1fr] gap-5">
                    <span className="grid size-14 place-items-center rounded-full bg-teal-100 text-teal-700"><Glyph className="size-6" strokeWidth={1.8} aria-hidden="true" /></span>
                    <div>
                      <p className="text-sm font-semibold text-gold-700">{stepLabel} {index + 1}</p>
                      <h3 className="mt-1 text-3xl text-navy-800">{step.title}</h3>
                      <p className="mt-2 text-lg leading-relaxed text-slate">{step.text}</p>
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
        {image?.src ? <Reveal kind="wipe" className="relative hidden aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-foam lg:block"><Photo image={image} sizes="40vw" /></Reveal> : null}
      </div>
    </section>
  );
}
