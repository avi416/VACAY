import type { Metadata } from "next";
import Link from "next/link";
import { Anchor, ArrowLeft } from "lucide-react";
import { AdvisorBand, CtaBand, PageHero, RailCards, SectionHeading, Statement } from "@/components/sections/shared";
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
            <RailCards items={cruises.types.items} href={(item) => detailHref(routes.cruises, item)} />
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
      <section className="bg-ice">
        <div className="shell grid gap-12 py-16 sm:py-24 lg:grid-cols-2 lg:gap-20 lg:py-32">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal kind="wipe" className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-foam lg:aspect-[4/5] lg:rounded-[1.75rem]"><Photo image={cruises.combine.image} sizes="(min-width: 1024px) 45vw, 100vw" /></Reveal>
          </div>
          <div>
            <Reveal>
              {cruises.combine.eyebrow ? <p className="eyebrow">{cruises.combine.eyebrow}</p> : null}
              <h2 className="mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.08] text-navy-800">{cruises.combine.title}</h2>
              <p className="mt-6 text-xl leading-relaxed text-slate">{cruises.combine.text}</p>
            </Reveal>
            {cruises.combine.ports.length ? (
              <>
                <Reveal><h3 className="eyebrow mt-10 font-sans">{cruises.combine.portsTitle}</h3></Reveal>
                <ul className="mt-5 flex flex-wrap gap-2.5">
                  {cruises.combine.ports.map((port, index) => (
                    <li key={index} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-lg text-navy-800">
                      <Anchor className="size-4 text-teal-600" aria-hidden="true" />{port}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            <Link href={contactHref(cruises.combine.formChoice || cruises.combine.title)} className="btn btn-primary mt-10">{cruises.combine.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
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
      <CtaBand cta={cruises.cta} />
    </>
  );
}
