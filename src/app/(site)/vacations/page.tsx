import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdvisorBand, CtaBand, PageHero, PhotoCards, SectionHeading, ServicesGrid } from "@/components/sections/shared";
import { Reveal } from "@/components/ui/Reveal";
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

  return (
    <>
      <PageHero hero={vacations.hero}>
        <Link href={routes.contact} className="btn btn-light">{vacations.cta.button || "לשאלון ההתאמה"}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
      </PageHero>

      {vacations.types.items.length ? (
        <section className="bg-white py-24">
          <div className="shell">
            <SectionHeading eyebrow="סגנון החופשה" title={vacations.types.title} intro={vacations.types.intro} />
            <PhotoCards items={vacations.types.items} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      <AdvisorBand title="לא בטוחים איזו חופשה מתאימה לכם?" text="ספרו לנו בכמה מילים מי נוסע ומה אתם אוהבים, ונחזור אליכם עם כמה רעיונות." whatsappHref={whatsappHref(settings.contact)} phone={settings.contact.phone} tel={telHref(settings.contact)} />

      <ServicesGrid services={services} />

      {vacations.regions.items.length ? (
        <section className="bg-white py-24">
          <div className="shell">
            <SectionHeading eyebrow="יעדים" title={vacations.regions.title} intro={vacations.regions.intro} />
            <PhotoCards items={vacations.regions.items} href={(item) => detailHref(routes.vacations, item)} />
          </div>
        </section>
      ) : null}

      {vacations.inspiration.tags.length ? (
        <section className="bg-navy-800 py-20">
          <div className="shell">
            <SectionHeading eyebrow="רעיונות" title={vacations.inspiration.title} dark />
            <ul className="mt-10 flex flex-wrap gap-3">
              {vacations.inspiration.tags.map((tag, index) => (
                <li key={index}>
                  <Reveal delay={index * 50}>
                    <Link href={contactHref(tag)} className="inline-flex min-h-12 items-center rounded border border-white/40 px-6 text-lg font-semibold text-white transition-colors hover:bg-white hover:text-navy-800">{tag}</Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <div><CtaBand cta={vacations.cta} whatsappHref={whatsappHref(settings.contact)} /></div>
    </>
  );
}
