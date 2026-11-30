import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft, CalendarDays, ChevronLeft } from "lucide-react";
import { CtaBand, RailCards } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import type { ImageValue } from "@/lib/content/fields";
import { detailHref, type Detail, type DetailBase } from "@/lib/details";
import { contactHref } from "@/lib/links";

type Props = {
  item: Detail;
  siblings: Detail[];
  base: DetailBase;
  parentLabel: string;
  topic: string;
  cta: { title: string; text: string; button: string; image: ImageValue };
  labels: { included: string; bestTime: string; offerTitle: string; offerButton: string; more: string };
  homeLabel: string;
};

const two = (index: number) => String(index + 1).padStart(2, "0");

/** The page behind a card: what it is, what is included, and only then the way to ask for an offer. */
export function DetailPage({ item, siblings, base, parentLabel, topic, cta, labels, homeLabel }: Props) {
  const paragraphs = item.body.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const [opening, ...rest] = paragraphs;
  const gallery = item.gallery.filter((image) => image.src);
  const offerHref = contactHref(topic);

  return (
    <>
      <section className="relative isolate flex min-h-[82svh] flex-col justify-end bg-navy-900 pt-20 text-white">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <Photo image={item.heroImage.src ? item.heroImage : item.image} sizes="100vw" priority className="slide-drift" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-950/45 to-navy-950/30" />
        </div>
        <div className="shell pb-14 pt-24 lg:pb-20">
          <nav aria-label="מיקום באתר" className="hero-rise">
            <ol className="flex flex-wrap items-center gap-1.5 text-white/75">
              <li><Link href="/" className="inline-block py-1 hover:text-white">{homeLabel}</Link></li>
              <li aria-hidden="true"><ChevronLeft className="size-4" /></li>
              <li><Link href={base} className="inline-block py-1 hover:text-white">{parentLabel}</Link></li>
              <li aria-hidden="true"><ChevronLeft className="size-4" /></li>
              <li aria-current="page" className="font-semibold text-white">{item.title}</li>
            </ol>
          </nav>
          <h1 className="hero-rise mt-6 max-w-5xl text-[clamp(3.25rem,10vw,9rem)] leading-[0.98]" style={{ "--delay": "120ms" } as CSSProperties}>{item.title}</h1>
          {item.lead ? <p className="hero-rise mt-7 max-w-2xl text-xl leading-relaxed text-white/85 sm:text-2xl" style={{ "--delay": "240ms" } as CSSProperties}>{item.lead}</p> : null}
        </div>
      </section>

      <section className="bg-ice py-16 sm:py-24 lg:py-32">
        <div className="shell">
          {opening ? <Reveal><p className="max-w-5xl font-display text-[clamp(1.7rem,3.4vw,3rem)] leading-[1.3] text-navy-800">{opening}</p></Reveal> : null}
          <div className="mt-16 grid gap-14 lg:grid-cols-[1.3fr_1fr] lg:gap-24">
            <div className="grid content-start gap-6">
              {rest.map((paragraph, index) => <Reveal key={index}><p className="text-xl leading-relaxed text-slate">{paragraph}</p></Reveal>)}
              {item.bestTime ? (
                <Reveal className="mt-4 flex items-start gap-4 border-t border-navy-800/20 pt-8">
                  <CalendarDays className="mt-1 size-7 shrink-0 text-teal-600" aria-hidden="true" />
                  <p className="text-xl text-ink"><b className="block font-display text-2xl font-normal text-navy-800">{labels.bestTime}</b>{item.bestTime}</p>
                </Reveal>
              ) : null}
            </div>
            {item.highlights.length ? (
              <aside className="lg:sticky lg:top-28 lg:self-start">
                <Reveal>
                  <h2 className="text-4xl text-navy-800">{labels.included}</h2>
                  <ul className="mt-6">
                    {item.highlights.map((highlight, index) => (
                      <li key={index} className="grid grid-cols-[auto_1fr] items-baseline gap-5 border-t border-navy-800/20 py-5">
                        <span className="text-sm font-semibold tabular-nums text-teal-700">{two(index)}</span>
                        <span className="font-display text-2xl leading-snug text-navy-800">{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </aside>
            ) : null}
          </div>
        </div>
      </section>

      {gallery.length ? (
        <section className="bg-ice pb-16 sm:pb-24 lg:pb-32">
          <div className="shell">
          <ul className={`grid gap-4 ${gallery.length === 1 ? "" : "swipe lg:grid-cols-2"} ${gallery.length >= 3 ? "lg:grid-cols-3" : ""}`}>
            {gallery.slice(0, 6).map((image, index) => (
              <li key={index} className={`${gallery.length >= 4 && index === 0 ? "lg:col-span-2" : ""} ${index % 2 ? "lg:mt-12" : ""}`}>
                <Reveal kind="wipe" delay={(index % 3) * 120} className="relative h-72 overflow-hidden rounded-sm bg-foam sm:h-96"><Photo image={image} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" /></Reveal>
              </li>
            ))}
          </ul>
          </div>
        </section>
      ) : null}

      {/* The offer comes after the reading. */}
      <section className="bg-white">
        <div className="shell">
          <Reveal className="grid items-center gap-8 border-b border-navy-800/20 py-16 lg:grid-cols-[1.5fr_auto]">
            <p className="font-display text-[clamp(1.9rem,3.8vw,3.25rem)] leading-tight text-navy-800">{labels.offerTitle}</p>
            <Link href={offerHref} className="btn btn-primary">{labels.offerButton}{item.title}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
          </Reveal>
        </div>
      </section>

      {siblings.length ? (
        <section className="bg-white py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <Reveal><h2 className="text-[clamp(2.1rem,4.8vw,3.75rem)] text-navy-800">{labels.more}</h2></Reveal>
            <RailCards items={siblings} label={labels.more} href={(sibling) => detailHref(base, sibling)} />
          </div>
        </section>
      ) : null}

      <CtaBand cta={cta} />
    </>
  );
}
