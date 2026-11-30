import type { Metadata } from "next";
import { ServiceStrip } from "@/components/sections/ServiceStrip";
import { PageHero, SectionHeading, ServicesGrid, ValuesRow } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.about.seo, routes.about);
}

export default async function AboutPage() {
  const content = await getContent();
  const { about, services } = content;

  return (
    <>
      <PageHero hero={about.hero} />

      {/* What guides us, in one row under the opening. */}
      {about.values.items.length ? (
        <section className="bg-white py-12 sm:py-16">
          <div className="shell">
            {about.values.title ? <div className="mb-10"><SectionHeading eyebrow={about.values.eyebrow} title={about.values.title} /></div> : null}
            <ValuesRow items={about.values.items} withText />
          </div>
        </section>
      ) : null}

      {/* The story on a deep navy card: a wide strip of photographs on top, a faint map behind the words. */}
      <section className="bg-white pb-12 sm:pb-16">
        <div className="shell">
          <Reveal className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[1.5rem] bg-navy-800 text-white shadow-[0_12px_24px_rgb(1_50_80/0.2)] lg:rounded-[1.75rem]">
            {about.story.image.src ? <div className="relative m-2 h-32 overflow-hidden rounded-[1.1rem] sm:m-3 sm:h-44 lg:h-52"><Photo image={about.story.image} sizes="(min-width: 1152px) 72rem, 100vw" /></div> : null}
            {about.story.backdrop.src ? <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-1/3 -z-10 opacity-[0.12]"><Photo image={{ src: about.story.backdrop.src, alt: "" }} sizes="(min-width: 1152px) 72rem, 100vw" tone={false} /></div> : null}
            <div className="grid gap-5 p-6 sm:p-10 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-12 lg:p-12">
              <div>
                {about.story.eyebrow ? <p className="eyebrow on-dark">{about.story.eyebrow}</p> : null}
                <h2 className="bg-[linear-gradient(100deg,#7ddadd,#c8eeeb_55%,#5fd0c9)] bg-clip-text text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-transparent">{about.story.title}</h2>
              </div>
              <div className="grid gap-4">
                {about.story.paragraphs.map((paragraph, index) => <p key={index} className="text-base leading-relaxed text-white/90 sm:text-lg">{paragraph}</p>)}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* What can be planned with us: the services on the moving strip. */}
      {services.items.length ? (
        <section className="bg-white pt-4">
          {about.plan.title ? <div className="shell"><SectionHeading title={about.plan.title} /></div> : null}
          <ServiceStrip items={services.items.map((item) => ({ icon: item.icon, title: item.title, href: detailHref(routes.services, item) }))} />
        </section>
      ) : null}

      <ServicesGrid services={services} />
    </>
  );
}
