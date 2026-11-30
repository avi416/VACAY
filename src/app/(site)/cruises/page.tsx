import type { Metadata } from "next";
import Link from "next/link";
import { Anchor, ArrowLeft } from "lucide-react";
import { AdvisorBand, PageHero, RailCards, SectionHeading, Statement } from "@/components/sections/shared";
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

      {/* Joining a cruise to a trip: one compact band, the text and the ports on the photograph, darker on the text side. */}
      <section className="bg-white p-2.5 sm:p-4 lg:p-5">
        <div className="frame relative isolate overflow-hidden bg-lagoon-900 text-white">
          {cruises.combine.image.src ? (
            <div className="absolute inset-0 -z-10">
              <Photo image={cruises.combine.image} sizes="100vw" />
              <div className="absolute inset-0 bg-lagoon-900/70 lg:bg-transparent lg:bg-gradient-to-l lg:from-lagoon-900/95 lg:via-lagoon-900/75 lg:via-50% lg:to-lagoon-900/10" />
            </div>
          ) : null}
          <div className="max-w-3xl px-5 py-9 sm:px-12 sm:py-16 lg:px-16 lg:py-20">
            <Reveal>
              {cruises.combine.eyebrow ? <p className="eyebrow on-dark">{cruises.combine.eyebrow}</p> : null}
              <h2 className="mt-2 text-[clamp(1.9rem,4vw,3.25rem)] leading-[1.08] text-white sm:mt-3">{cruises.combine.title}</h2>
              <p className="mt-3 text-base leading-relaxed text-white/85 sm:mt-4 sm:text-lg lg:text-xl">{cruises.combine.text}</p>
            </Reveal>
            {cruises.combine.ports.length ? (
              <>
                {cruises.combine.portsTitle ? <h3 className="mt-6 text-sm font-semibold text-gold-300 sm:mt-8">{cruises.combine.portsTitle}</h3> : null}
                {/* Phones: one row that moves sideways with a thumb. Wider screens: wrapped. */}
                <ul className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto overscroll-x-contain px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                  {cruises.combine.ports.map((port, index) => (
                    <li key={index} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white/12 px-4 py-2 text-base text-white ring-1 ring-white/20 backdrop-blur-sm">
                      <Anchor className="size-4 text-teal-300" aria-hidden="true" />{port}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            <Link href={contactHref(cruises.combine.formChoice || cruises.combine.title)} className="btn btn-light mt-7 sm:mt-9">{cruises.combine.button}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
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
    </>
  );
}
