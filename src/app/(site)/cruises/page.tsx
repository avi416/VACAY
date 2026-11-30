import type { Metadata } from "next";
import Link from "next/link";
import { Anchor, ArrowLeft } from "lucide-react";
import { AdvisorBand, CtaBand, PageHero, PhotoCards, SectionHeading } from "@/components/sections/shared";
import { Icon } from "@/components/ui/Icon";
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
      <PageHero hero={cruises.hero} logo={settings.brand.logoCruisesLight}>
        <Link href={contactHref("קרוז")} className="btn btn-light">{cruises.cta.button || "לשאלון ההתאמה"}<ArrowLeft className="size-5" aria-hidden="true" /></Link>
      </PageHero>

      {cruises.types.items.length ? (
        <section className="bg-white py-24">
          <div className="shell">
            <SectionHeading eyebrow="סגנון ההפלגה" title={cruises.types.title} intro={cruises.types.intro} />
            <ul className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {cruises.types.items.map((item, index) => (
                <li key={index}>
                  <Reveal delay={(index % 3) * 100}>
                    <Link href={detailHref(routes.cruises, item)} className="card-zoom group flex flex-col items-center text-center">
                      <span className="porthole relative block aspect-square w-56">
                        <span className="relative block size-full overflow-hidden rounded-full bg-navy-800"><Photo image={item.image} sizes="224px" /></span>
                        <span className="absolute -bottom-3 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-full bg-navy-800 text-white ring-4 ring-white"><Icon name={item.icon} className="size-7" /></span>
                      </span>
                      <span className="mt-8 block font-display text-3xl font-medium text-navy-800">{item.title}</span>
                      <span className="mt-2 block max-w-xs text-lg leading-relaxed text-slate">{item.text}</span>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <AdvisorBand title="קרוז ראשון? נעשה לכם סדר" text="חברת שייט, אונייה, סוג חדר ומסלול: נעבור איתכם על הכול בשיחה אחת קצרה." whatsappHref={whatsappHref(settings.contact)} phone={settings.contact.phone} tel={telHref(settings.contact)} />

      {cruises.regions.items.length ? (
        <section className="bg-ice py-24">
          <div className="shell">
            <SectionHeading eyebrow="מסלולים" title={cruises.regions.title} intro={cruises.regions.intro} />
            <PhotoCards items={cruises.regions.items} columns={4} href={(item) => detailHref(routes.cruises, item)} />
          </div>
        </section>
      ) : null}

      <section className="metal on-dark">
        <div className="shell grid items-center gap-14 py-24 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="שילוב בטיול" title={cruises.combine.title} dark />
            <Reveal delay={100}><p className="mt-6 text-xl leading-relaxed text-white/85">{cruises.combine.text}</p></Reveal>
            {cruises.combine.ports.length ? (
              <Reveal delay={200}>
                <h3 className="mt-10 font-sans text-sm font-bold tracking-widest text-teal-300">{cruises.combine.portsTitle}</h3>
                <ul className="mt-4 flex flex-wrap gap-3">
                  {cruises.combine.ports.map((port, index) => (
                    <li key={index} className="inline-flex min-h-11 items-center gap-2 rounded border border-white/40 px-5 text-lg font-semibold text-white"><Anchor className="size-4 text-teal-300" aria-hidden="true" />{port}</li>
                  ))}
                </ul>
              </Reveal>
            ) : null}
            <Reveal delay={300}><Link href={contactHref("קרוז בשילוב טיול קיים")} className="btn btn-light mt-10">בדקו לי מסלול<ArrowLeft className="size-5" aria-hidden="true" /></Link></Reveal>
          </div>
          <Reveal delay={150}>
            <div className="card-zoom relative aspect-[4/3] overflow-hidden rounded-md bg-navy-900"><Photo image={cruises.combine.image} sizes="(min-width: 1024px) 50vw, 100vw" /></div>
          </Reveal>
        </div>
      </section>

      {cruises.lines.items.length ? (
        <section className="bg-white py-24">
          <div className="shell">
            <SectionHeading eyebrow="חברות השייט" title={cruises.lines.title} intro={cruises.lines.intro} />
            <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
              {cruises.lines.items.map((line, index) => (
                <li key={index}>
                  <Reveal delay={(index % 4) * 70} className="grid h-full min-h-24 place-items-center border-t-2 border-navy-800 px-4 py-6 text-center font-display text-xl font-medium text-navy-800" >
                    <span dir="ltr">{line}</span>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <CtaBand cta={cruises.cta} whatsappHref={whatsappHref(settings.contact)} />
    </>
  );
}
