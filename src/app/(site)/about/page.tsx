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
            <Reveal kind="wipe" className="relative aspect-[16/11] overflow-hidden rounded-sm bg-foam"><Photo image={about.story.image} sizes="(min-width: 1024px) 55vw, 100vw" /></Reveal>
            <div className="grid gap-6">
              {rest.map((paragraph, index) => (
                <Reveal key={index} delay={index * 80}><p className="text-xl leading-relaxed text-slate">{paragraph}</p></Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {about.values.items.length ? (
        <section className="metal on-dark py-16 sm:py-24 lg:py-32">
          <div className="shell grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
            <Reveal className="lg:sticky lg:top-28 lg:self-start">
              {about.values.eyebrow ? <p className="eyebrow on-dark">{about.values.eyebrow}</p> : null}
              <h2 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[1.05] text-white">{about.values.title}</h2>
            </Reveal>
            <ul>
              {about.values.items.map((item, index) => (
                <li key={index}>
                  <Reveal className="grid grid-cols-[auto_1fr] gap-x-8 border-t border-white/20 py-10">
                    <span className="grid size-14 place-items-center rounded-full bg-white/10 text-gold-300 ring-1 ring-white/20"><Icon name={item.icon} className="size-7" /></span>
                    <span>
                      <h3 className="text-4xl text-white">{item.title}</h3>
                      <p className="mt-3 max-w-xl text-xl leading-relaxed text-white/80">{item.text}</p>
                    </span>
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
