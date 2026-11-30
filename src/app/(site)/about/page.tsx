import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { PageHero, ServicesGrid } from "@/components/sections/shared";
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

      {/* What guides us: a row of values under a centred heading, thin lines between them on a desktop; two by two on a phone. */}
      {about.values.items.length ? (
        <section className="bg-white py-14 sm:py-20 lg:py-24">
          <div className="shell">
            <Reveal className="text-center">
              {about.values.eyebrow ? <p className="eyebrow">{about.values.eyebrow}</p> : null}
              <h2 className="mt-3 text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.08] text-navy-800">{about.values.title}</h2>
            </Reveal>
            <ul className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-8 lg:mt-14 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))] lg:gap-x-0 lg:[&>li+li]:border-s lg:[&>li+li]:border-navy-800/10"
              style={{ "--n": about.values.items.length <= 4 ? about.values.items.length : 3 } as CSSProperties}>
              {about.values.items.map((item, index) => (
                <li key={index} className="lg:px-8">
                  <Reveal delay={(index % 4) * 80} className="flex h-full flex-col items-center text-center">
                    <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-100 to-white text-teal-700 ring-1 ring-teal-500/20 sm:size-16 sm:rounded-[1.25rem]">
                      <Icon name={item.icon} className="size-6 sm:size-7" />
                    </span>
                    <h3 className="mt-4 text-xl leading-tight text-navy-800 sm:mt-5 sm:text-2xl lg:text-[1.75rem]">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate sm:mt-2 sm:text-base lg:text-lg">{item.text}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <ServicesGrid services={services} />
    </>
  );
}
