import type { Metadata } from "next";
import { AdvisorBand, CtaBand, Mosaic, PageHero, RailCards, SectionHeading, ServicesGrid, Statement } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { routes, telHref, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.vacations.seo, routes.vacations);
}

export default async function VacationsPage() {
  const content = await getContent();
  const { vacations, services, settings } = content;

  return (
    <>
      <PageHero hero={vacations.hero} />

      {vacations.types.items.length ? (
        <section className="bg-ice py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <Statement eyebrow={vacations.types.eyebrow} title={vacations.types.title} text={vacations.types.intro} />
            <Mosaic items={vacations.types.items} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      {vacations.inspiration.tags.length ? (
        <section className="bg-navy-900 py-14 text-white">
          <div className="shell">
            {vacations.inspiration.title ? <p className="font-display text-2xl text-white sm:text-3xl">{vacations.inspiration.title}</p> : null}
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {vacations.inspiration.tags.map((tag, index) => <li key={index} className="rounded-full border border-white/30 px-4 py-2 text-lg">{tag}</li>)}
            </ul>
          </div>
        </section>
      ) : null}

      {vacations.regions.items.length ? (
        <section className="bg-white py-16 sm:py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow={vacations.regions.eyebrow} title={vacations.regions.title} intro={vacations.regions.intro} />
            <RailCards items={vacations.regions.items} label={vacations.regions.title} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      <AdvisorBand title={vacations.advisor.title} text={vacations.advisor.text} button={content.ui.contact.whatsappButton} whatsappHref={whatsappHref(settings.contact)} phone={settings.contact.phone} tel={telHref(settings.contact)} />

      <ServicesGrid services={services} />
      <CtaBand cta={vacations.cta} />
    </>
  );
}
