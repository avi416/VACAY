import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft, CalendarDays, ChevronLeft } from "lucide-react";
import { CtaBand, PhotoCards } from "@/components/sections/shared";
import { BrandIcon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { detailHref, type Detail, type DetailBase } from "@/lib/details";
import { contactHref } from "@/lib/links";

type Props = {
  item: Detail;
  siblings: Detail[];
  base: DetailBase;
  parentLabel: string;
  topic: string;
  whatsappHref: string;
  cta: { title: string; text: string; button: string };
};

const two = (index: number) => String(index + 1).padStart(2, "0");

/** The page behind a card: what it is, what is included, and only then the way to ask for an offer. */
export function DetailPage({ item, siblings, base, parentLabel, topic, whatsappHref, cta }: Props) {
  const paragraphs = item.body.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const gallery = item.gallery.filter((image) => image.src);
  const offerHref = contactHref(topic);

  return (
    <>
      <section className="bg-ice pt-20">
        <div className="shell pb-14 pt-10 lg:pb-20">
          <nav aria-label="מיקום באתר">
            <ol className="flex flex-wrap items-center gap-1.5 text-slate">
              <li><Link href="/" className="inline-block py-1 hover:text-navy-800">עמוד הבית</Link></li>
              <li aria-hidden="true"><ChevronLeft className="size-4" /></li>
              <li><Link href={base} className="inline-block py-1 hover:text-navy-800">{parentLabel}</Link></li>
              <li aria-hidden="true"><ChevronLeft className="size-4" /></li>
              <li aria-current="page" className="font-bold text-navy-800">{item.title}</li>
            </ol>
          </nav>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-end lg:gap-16">
            <div>
              <h1 className="hero-rise text-[clamp(2.75rem,6.4vw,5.5rem)] font-medium leading-[1.03] text-navy-800">{item.title}</h1>
              {item.lead ? <p className="hero-rise mt-6 max-w-xl text-xl leading-relaxed text-slate sm:text-2xl" style={{ "--delay": "120ms" } as CSSProperties}>{item.lead}</p> : null}
              <div className="hero-rise mt-9 flex flex-wrap gap-4" style={{ "--delay": "240ms" } as CSSProperties}>
                <Link href={offerHref} className="btn btn-primary">קבלו הצעה<ArrowLeft className="size-5" aria-hidden="true" /></Link>
                {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp"><BrandIcon name="whatsapp" className="size-5" />וואטסאפ</a> : null}
              </div>
            </div>
            <div className="hero-rise relative aspect-[16/11] overflow-hidden rounded-sm bg-foam" style={{ "--delay": "120ms" } as CSSProperties}><Photo image={item.image} sizes="(min-width: 1024px) 50vw, 100vw" priority /></div>
          </div>
        </div>
      </section>

      <section className="bg-white py-20 lg:py-24">
        <div className="shell grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <div className="grid content-start gap-6">
            {paragraphs.map((paragraph, index) => (
              <Reveal key={index}><p className={index === 0 ? "font-display text-2xl leading-relaxed text-navy-800 sm:text-3xl" : "text-xl leading-relaxed text-slate"}>{paragraph}</p></Reveal>
            ))}
          </div>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <Reveal className="border-t-2 border-navy-800 pt-6">
              {item.highlights.length ? (
                <>
                  <h2 className="text-3xl font-medium text-navy-800">מה כלול אצלנו</h2>
                  <ul className="mt-4">
                    {item.highlights.map((highlight, index) => (
                      <li key={index} className="flex items-baseline gap-4 border-b border-navy-800/15 py-3.5 text-lg text-ink"><span className="text-sm font-bold tabular-nums text-teal-700">{two(index)}</span>{highlight}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              {item.bestTime ? (
                <p className="mt-6 flex items-start gap-3 text-lg text-ink"><CalendarDays className="mt-1 size-6 shrink-0 text-teal-600" aria-hidden="true" /><span><b className="block text-navy-800">מתי כדאי</b>{item.bestTime}</span></p>
              ) : null}
              <Link href={offerHref} className="btn btn-primary mt-8 w-full">קבלו הצעה ל{item.title}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
            </Reveal>
          </aside>
        </div>
      </section>

      {gallery.length ? (
        <section className="bg-white pb-24">
          <ul className={`shell grid gap-4 ${gallery.length === 1 ? "" : gallery.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {gallery.slice(0, 6).map((image, index) => (
              <li key={index} className={gallery.length >= 4 && index === 0 ? "sm:col-span-2" : ""}>
                <Reveal delay={(index % 3) * 80} className="relative h-64 overflow-hidden rounded-sm bg-foam sm:h-80"><Photo image={image} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" /></Reveal>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {siblings.length ? (
        <section className="bg-ice py-24">
          <div className="shell">
            <Reveal><h2 className="text-[clamp(2rem,4.4vw,3.25rem)] font-medium text-navy-800">אולי יעניין אתכם גם</h2></Reveal>
            <PhotoCards items={siblings.slice(0, 3)} href={(sibling) => detailHref(base, sibling)} />
          </div>
        </section>
      ) : null}

      <CtaBand cta={cta} whatsappHref={whatsappHref} />
    </>
  );
}
