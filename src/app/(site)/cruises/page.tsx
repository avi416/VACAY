import type { Metadata } from "next";
import Link from "next/link";
import { Anchor, ArrowLeft } from "lucide-react";
import { AdvisorBand, CtaBand, Mosaic, PageHero, RailCards, SectionHeading, Statement } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { contactHref, routes, telHref, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.cruises.seo, routes.cruises);
}


export default async function CruisesPage() {
  const content = await getContent();
  const { cruises, settings } = content;

  return (
    <>
      <PageHero hero={cruises.hero} logo={settings.brand.logoCruisesLight} />

      {cruises.types.items.length ? (
        <section className="bg-ice py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <Statement eyebrow={cruises.types.eyebrow} title={cruises.types.title} text={cruises.types.intro} />
            <Mosaic items={cruises.types.items} href={(item) => detailHref(routes.cruises, item)} />
          </div>
        </section>
      ) : null}

      {cruises.regions.items.length ? (
        <section className="bg-white py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow={cruises.regions.eyebrow} title={cruises.regions.title} intro={cruises.regions.intro} />
            <RailCards items={cruises.regions.items} label={cruises.regions.title} href={(item) => detailHref(routes.cruises, item)} />
          </div>
        </section>
      ) : null}

      {/* Joining a cruise to a trip: the photograph stays while the ports scroll past. */}
      <section className="metal on-dark">
        <div className="shell grid gap-14 py-16 sm:py-24 lg:grid-cols-2 lg:gap-24 lg:py-32">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal kind="wipe" className="relative aspect-[4/5] overflow-hidden rounded-sm bg-navy-900"><Photo image={cruises.combine.image} sizes="(min-width: 1024px) 45vw, 100vw" /></Reveal>
          </div>
          <div>
            <Reveal>
              {cruises.combine.eyebrow ? <p className="eyebrow on-dark">{cruises.combine.eyebrow}</p> : null}
              <h2 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[1.05] text-white">{cruises.combine.title}</h2>
              <p className="mt-8 text-xl leading-relaxed text-white/80 sm:text-2xl">{cruises.combine.text}</p>
            </Reveal>
            {cruises.combine.ports.length ? (
              <>
                <Reveal><h3 className="eyebrow on-dark mt-14 font-sans">{cruises.combine.portsTitle}</h3></Reveal>
                <ul className="mt-5">
                  {cruises.combine.ports.map((port, index) => (
                    <li key={index}>
                      <Reveal className="grid grid-cols-[auto_1fr] items-baseline gap-6 border-t border-white/20 py-6">
                        <Anchor className="size-5 text-gold-300" aria-hidden="true" />
                        <span className="font-display text-4xl leading-none text-white sm:text-5xl">{port}</span>
                      </Reveal>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            <Link href={contactHref("קרוז בשילוב טיול קיים")} className="btn btn-light mt-8">{cruises.combine.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      {cruises.lines.items.length ? (
        <section id="lines" className="scroll-mt-24 bg-white pt-16 sm:pt-24 lg:pt-32">
          <div className="shell"><SectionHeading eyebrow={cruises.lines.eyebrow} title={cruises.lines.title} intro={cruises.lines.intro} /></div>
          <ul className="shell mt-10 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
            {cruises.lines.items.map((line, index) => (
              <li key={index} dir="ltr" className="border-t border-navy-800/15 py-4 text-right font-display text-xl text-navy-800 lg:text-2xl">{line}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <AdvisorBand title={cruises.advisor.title} text={cruises.advisor.text} button={content.ui.contact.whatsappButton} whatsappHref={whatsappHref(settings.contact)} phone={settings.contact.phone} tel={telHref(settings.contact)} />
      <div className="bg-white pt-24" />
      <CtaBand cta={cruises.cta} />
    </>
  );
}
