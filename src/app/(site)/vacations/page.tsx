import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdvisorBand, PageHero, RailCards, SectionHeading, ServicesGrid, Statement } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { contactHref, routes, telHref, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.vacations.seo, routes.vacations);
}

export default async function VacationsPage() {
  const content = await getContent();
  const { vacations, services, settings } = content;

  // A small card in the corner of the photograph, leading to destinations and inspiration.
  const corner = vacations.corner.title ? (
    <Link href={routes.destinations} className="card-zoom group relative isolate flex aspect-[16/7] flex-col items-center justify-end overflow-hidden rounded-[1.1rem] border border-[#05979b] p-3 text-center text-white sm:aspect-[16/6] lg:aspect-[4/5]">
      <span className="absolute inset-0 -z-10">
        <Photo image={vacations.corner.image} sizes="(min-width: 1024px) 16rem, 100vw" />
        <span className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent via-40% to-lagoon-800/80" />
      </span>
      <span className="block text-xl font-bold leading-tight [text-shadow:0_2px_14px_rgb(4_45_66/0.5)]">{vacations.corner.title}</span>
      {vacations.corner.button ? <span className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-navy-800 transition-colors group-hover:bg-mint">{vacations.corner.button}<ArrowLeft className="size-4" aria-hidden="true" /></span> : null}
    </Link>
  ) : undefined;

  return (
    <>
      <PageHero hero={vacations.hero} corner={corner} cornerWidth="min(20%, 15rem)" />

      {vacations.types.items.length ? (
        <section className="bg-white py-14 sm:py-20">
          <div className="shell">
            <Statement eyebrow={vacations.types.eyebrow} title={vacations.types.title} text={vacations.types.intro} />
            <RailCards items={vacations.types.items} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      {vacations.inspiration.tags.length ? (
        // Ideas to start from: each one opens the form with the idea already written in.
        <section className="bg-white pt-12 sm:pt-16">
          <div className="shell">
            <div className="overflow-hidden rounded-2xl bg-mint px-5 py-8 text-center sm:px-10 sm:py-14 lg:rounded-[1.75rem]">
              {vacations.inspiration.title ? <h2 className="text-metal text-[clamp(1.9rem,3.2vw,2.75rem)]">{vacations.inspiration.title}</h2> : null}
              {vacations.inspiration.text ? <p className="mt-2 text-lg text-slate">{vacations.inspiration.text}</p> : null}
              {/* Phones: two rows that move sideways with a thumb. Wider screens: centred and wrapped. */}
              <ul className="no-scrollbar -mx-5 mt-6 grid auto-cols-max grid-flow-col grid-rows-2 gap-2 overflow-x-auto overscroll-x-contain px-5 pb-1 sm:mx-auto sm:mt-7 sm:flex sm:max-w-4xl sm:flex-wrap sm:justify-center sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0">
                {vacations.inspiration.tags.map((tag, index) => (
                  <li key={index}>
                    <Link href={contactHref(tag)}
                      className="group inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-base font-medium text-navy-800 sm:min-h-12 sm:px-5 sm:text-lg shadow-[0_6px_18px_-12px_rgb(2_50_81/0.5)] ring-1 ring-navy-800/10 transition-colors duration-300 hover:bg-navy-800 hover:text-white hover:ring-navy-800">
                      {tag}
                      <ArrowLeft className="size-4 opacity-40 transition-all duration-300 group-hover:-translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {vacations.regions.items.length ? (
        <section className="bg-white py-14 sm:py-20">
          <div className="shell">
            <SectionHeading eyebrow={vacations.regions.eyebrow} title={vacations.regions.title} intro={vacations.regions.intro} />
            <RailCards items={vacations.regions.items} label={vacations.regions.title} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      <AdvisorBand title={vacations.advisor.title} text={vacations.advisor.text} button={content.ui.contact.whatsappButton} whatsappHref={whatsappHref(settings.contact)} phone={settings.contact.phone} tel={telHref(settings.contact)} />

      <ServicesGrid services={services} />
    </>
  );
}
