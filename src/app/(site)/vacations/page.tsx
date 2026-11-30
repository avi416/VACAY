import type { Metadata } from "next";
import { AdvisorBand, CtaBand, Mosaic, PageHero, RailCards, SectionHeading, ServicesGrid, Statement } from "@/components/sections/shared";
import { Marquee } from "@/components/ui/Marquee";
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
        <section className="bg-ice py-24 lg:py-32">
          <div className="shell">
            <Statement eyebrow="סגנון החופשה" title={vacations.types.title} text={vacations.types.intro} />
            <Mosaic items={vacations.types.items} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      <Marquee words={vacations.inspiration.tags} dark />

      {vacations.regions.items.length ? (
        <section className="bg-white py-24 lg:py-32">
          <div className="shell">
            <SectionHeading eyebrow="יעדים" title={vacations.regions.title} intro={vacations.regions.intro} />
            <RailCards items={vacations.regions.items} label={vacations.regions.title} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      <AdvisorBand title="לא בטוחים איזו חופשה מתאימה לכם?" text="ספרו לנו בכמה מילים מי נוסע ומה אתם אוהבים, ונחזור אליכם עם כמה רעיונות." whatsappHref={whatsappHref(settings.contact)} phone={settings.contact.phone} tel={telHref(settings.contact)} />

      <ServicesGrid services={services} />
      <CtaBand cta={vacations.cta} image={vacations.hero.image} />
    </>
  );
}
