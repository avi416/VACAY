import type { Metadata } from "next";
import Link from "next/link";
import { Anchor, ArrowLeft } from "lucide-react";
import { AdvisorBand, PageHero, PhotoBand, RailCards, SectionHeading, Statement } from "@/components/sections/shared";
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

      {/* Joining a cruise to a trip: the text and the ports beside a bright photograph. */}
      <PhotoBand image={cruises.combine.image} background="bg-ice">
        <Reveal>
          {cruises.combine.eyebrow ? <p className="eyebrow">{cruises.combine.eyebrow}</p> : null}
          <h2 className="mt-2 text-[clamp(1.9rem,4vw,3.25rem)] leading-[1.08] text-navy-800 sm:mt-3">{cruises.combine.title}</h2>
          <p className="mt-3 text-base leading-relaxed text-slate sm:mt-4 sm:text-lg">{cruises.combine.text}</p>
        </Reveal>
        {cruises.combine.ports.length ? (
          <>
            {cruises.combine.portsTitle ? <h3 className="mt-6 font-sans text-sm font-semibold text-gold-700 sm:mt-8">{cruises.combine.portsTitle}</h3> : null}
            {/* Phones: one row that moves sideways with a thumb. Wider screens: wrapped. */}
            <ul className="no-scrollbar -mx-[var(--gutter)] mt-3 flex gap-2 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {cruises.combine.ports.map((port, index) => (
                <li key={index} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-base text-navy-800 ring-1 ring-navy-800/10">
                  <Anchor className="size-4 text-teal-600" aria-hidden="true" />{port}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <Link href={contactHref(cruises.combine.formChoice || cruises.combine.title)} className="btn btn-primary mt-7 sm:mt-9">{cruises.combine.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
      </PhotoBand>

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
    </>
  );
}
