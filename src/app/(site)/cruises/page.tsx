import type { Metadata } from "next";
import Link from "next/link";
import { Anchor, ArrowLeft, ExternalLink } from "lucide-react";
import { AdvisorBand, PageHero, RailCards, SectionHeading, Statement } from "@/components/sections/shared";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { contactHref, routes, telHref, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.cruises.seo, routes.cruises);
}

const heading = "text-metal mt-2 text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.1]";

export default async function CruisesPage() {
  const content = await getContent();
  const { cruises, settings } = content;
  const combineChoice = cruises.combine.formChoice || cruises.combine.title;

  return (
    <>
      <PageHero hero={cruises.hero} logo={settings.brand.logoCruisesLight} />

      {cruises.types.items.length ? (
        <section className="bg-white py-14 sm:py-20">
          <div className="shell">
            <Statement eyebrow={cruises.types.eyebrow} title={cruises.types.title} text={cruises.types.intro} />
            <RailCards items={cruises.types.items} href={(item) => detailHref(routes.cruises, item)} />
          </div>
        </section>
      ) : null}

      {cruises.regions.items.length ? (
        <section className="bg-white pb-14 sm:pb-20">
          <div className="shell">
            <SectionHeading eyebrow={cruises.regions.eyebrow} title={cruises.regions.title} intro={cruises.regions.intro} />
            <RailCards items={cruises.regions.items} label={cruises.regions.title} href={(item) => detailHref(routes.cruises, item)} />
          </div>
        </section>
      ) : null}

      {/* Joining a cruise to a trip beside the sailings already announced: two columns, like "why us" and the questions on the home page. */}
      <section className="bg-white py-14 sm:py-20">
        <div className={`shell grid items-start gap-14 ${cruises.future.items.length ? "xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:gap-20" : ""}`}>
          <Reveal className="text-center xl:text-start">
            {cruises.combine.eyebrow ? <p className="eyebrow">{cruises.combine.eyebrow}</p> : null}
            <h2 className={heading}>{cruises.combine.title}</h2>
            {cruises.combine.text ? <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate sm:text-lg xl:mx-0">{cruises.combine.text}</p> : null}
            {cruises.combine.ports.length ? (
              <>
                {cruises.combine.portsTitle ? <h3 className="mt-6 font-sans text-sm font-semibold text-gold-700">{cruises.combine.portsTitle}</h3> : null}
                <ul className="mt-3 flex flex-wrap justify-center gap-2 xl:justify-start">
                  {cruises.combine.ports.map((port, index) => (
                    <li key={index}>
                      <Link href={contactHref(`${combineChoice} ${port}`)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-base font-semibold text-navy-800 ring-1 ring-[#05979b] transition-colors hover:bg-mint">
                        <Anchor className="size-4 text-teal-700" aria-hidden="true" />{port}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {cruises.combine.button ? <Link href={contactHref(combineChoice)} className="btn btn-primary group mt-8">{cruises.combine.button}<ArrowLeft className="size-5 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" /></Link> : null}
          </Reveal>

          {cruises.future.items.length ? (
            <div>
              <Reveal className="text-center xl:text-start"><h2 className={heading}>{cruises.future.title}</h2></Reveal>
              <ul className="mt-6 border-t border-teal-500/50">
                {cruises.future.items.map((item, index) => (
                  <li key={index} className="border-b border-teal-500/50 py-5">
                    <h3 className="text-lg text-navy-800 sm:text-xl">{item.title}</h3>
                    {item.text ? <p className="mt-1.5 text-base leading-relaxed text-slate sm:text-lg">{item.text}</p> : null}
                    {item.url && item.linkLabel ? (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 font-semibold text-teal-700 underline decoration-teal-500/40 underline-offset-4 transition-colors hover:text-navy-800">
                        {item.linkLabel}<ExternalLink className="size-4" aria-hidden="true" /><span className="sr-only">(נפתח בלשונית חדשה)</span>
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      {cruises.lines.items.length ? (
        <section id="lines" className="scroll-mt-24 bg-white pb-8 pt-4">
          <div className="shell">
            <SectionHeading eyebrow={cruises.lines.eyebrow} title={cruises.lines.title} intro={cruises.lines.intro} />
            <ul className="mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
              {cruises.lines.items.map((line, index) => (
                <li key={index} dir="ltr" className="flex min-h-11 items-center justify-center rounded-full bg-white px-3 text-center text-sm font-semibold text-navy-800 ring-1 ring-[#05979b] sm:text-base">{line}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <AdvisorBand title={cruises.advisor.title} text={cruises.advisor.text} button={content.ui.contact.whatsappButton} whatsappHref={whatsappHref(settings.contact)} phone={settings.contact.phone} tel={telHref(settings.contact)} />
    </>
  );
}
