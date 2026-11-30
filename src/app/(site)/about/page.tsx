import type { Metadata } from "next";
import { CtaBand, PageHero, SectionHeading, ServicesGrid } from "@/components/sections/shared";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { routes, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.about.seo, routes.about);
}

export default async function AboutPage() {
  const content = await getContent();
  const { about, services, settings } = content;

  return (
    <>
      <PageHero hero={about.hero} />

      <section className="bg-white py-24">
        <div className="shell grid items-center gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="הסיפור שלנו" title={about.story.title} />
            <div className="mt-6 grid gap-5">
              {about.story.paragraphs.map((paragraph, index) => (
                <Reveal key={index} delay={100 + index * 80}><p className="text-xl leading-relaxed text-slate">{paragraph}</p></Reveal>
              ))}
            </div>
          </div>
          <Reveal delay={150} className="relative isolate">
            <div className="card-zoom relative aspect-[4/5] overflow-hidden rounded-md bg-foam"><Photo image={about.story.image} sizes="(min-width: 1024px) 50vw, 100vw" /></div>
            <div aria-hidden="true" className="absolute -bottom-5 -start-5 -z-10 h-[80%] w-[80%] border border-teal-500" />
          </Reveal>
        </div>
      </section>

      {about.values.items.length ? (
        <section className="metal py-24">
          <div className="shell">
            <SectionHeading eyebrow="הערכים שלנו" title={about.values.title} dark />
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {about.values.items.map((item, index) => (
                <li key={index}>
                  <Reveal delay={index * 90} className="h-full border-t-2 border-teal-300 pt-6">
                    <Icon name={item.icon} className="size-9 text-teal-300" />
                    <h3 className="mt-5 text-2xl font-bold text-white">{item.title}</h3>
                    <p className="mt-2 text-lg leading-relaxed text-white/80">{item.text}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <ServicesGrid services={services} />
      <div><CtaBand cta={about.cta} whatsappHref={whatsappHref(settings.contact)} /></div>
    </>
  );
}
