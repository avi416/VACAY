import type { Metadata } from "next";
import { CtaBand, PageHero, ServicesGrid } from "@/components/sections/shared";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.about.seo, routes.about);
}


export default async function AboutPage() {
  const content = await getContent();
  const { about, services } = content;
  const [lead, ...rest] = about.story.paragraphs;

  return (
    <>
      <PageHero hero={about.hero} />

      {/* The story: one large opening paragraph, then the rest beside a photograph. */}
      <section className="bg-ice py-16 sm:py-24 lg:py-32">
        <div className="shell">
          <Reveal>
            {about.story.eyebrow ? <p className="eyebrow">{about.story.eyebrow}</p> : null}
            <h2 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[1.05] text-navy-800">{about.story.title}</h2>
            {lead ? <p className="mt-10 max-w-5xl font-display text-[clamp(1.6rem,3.2vw,2.75rem)] leading-[1.3] text-navy-800">{lead}</p> : null}
          </Reveal>
          <div className="mt-16 grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-20">
            <Reveal kind="wipe" className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-foam lg:rounded-[1.75rem]"><Photo image={about.story.image} sizes="(min-width: 1024px) 55vw, 100vw" /></Reveal>
            <div className="grid gap-6">
              {rest.map((paragraph, index) => (
                <Reveal key={index} delay={index * 80}><p className="text-xl leading-relaxed text-slate">{paragraph}</p></Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {about.values.items.length ? (
        <section className="bg-white py-16 sm:py-24 lg:py-32">
          <div className="shell grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
            <Reveal className="lg:sticky lg:top-28 lg:self-start">
              {about.values.eyebrow ? <p className="eyebrow">{about.values.eyebrow}</p> : null}
              <h2 className="mt-3 text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.08] text-navy-800">{about.values.title}</h2>
            </Reveal>
            <ul className="grid gap-4 sm:grid-cols-2">
              {about.values.items.map((item, index) => (
                <li key={index}>
                  <Reveal delay={(index % 2) * 80} className="h-full rounded-2xl bg-ice p-7 lg:rounded-[1.5rem] lg:p-9">
                    <span className="grid size-14 place-items-center rounded-full bg-white text-teal-700"><Icon name={item.icon} className="size-7" /></span>
                    <h3 className="mt-6 text-3xl text-navy-800">{item.title}</h3>
                    <p className="mt-3 text-lg leading-relaxed text-slate">{item.text}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <ServicesGrid services={services} />
      <CtaBand cta={about.cta} />
    </>
  );
}
