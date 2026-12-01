import type { Metadata } from "next";
import Image from "next/image";
import { ServiceStrip } from "@/components/sections/ServiceStrip";
import { PageHero, PageInvite, Section, ServicesGrid, ValuesRow } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { routes, tripContactHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.about.seo, routes.about);
}

/** Who we are, in the same look as the other pages: the values, the story beside a wide photograph, the services. */
export default async function AboutPage() {
  const content = await getContent();
  const { about, services, vacations } = content;

  return (
    <>
      <PageHero hero={about.hero} />

      {/* What guides us, in one row under the opening. */}
      {about.values.items.length ? (
        <div className="sx-values-wrap">
          {about.values.title ? <h2 className="sx-title mx-auto mb-[var(--hx-space-xl)] text-center">{about.values.title}</h2> : null}
          <ValuesRow items={about.values.items} withText />
        </div>
      ) : null}

      {/* The story: short paragraphs and a wide photograph. */}
      {about.story.title || about.story.paragraphs.length ? (
        <Section title={about.story.title}>
          {about.story.paragraphs.length ? <div className="sx-about-text">{about.story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : null}
          {about.story.image.src ? (
            <div className="sx-about-photo"><Image src={about.story.image.src} alt={about.story.image.alt} fill sizes="(min-width: 1024px) 64rem, 100vw" className="object-cover" /></div>
          ) : null}
        </Section>
      ) : null}

      {/* What can be planned with us: the services on the moving band. */}
      {services.items.length ? (
        <div className="pt-[var(--section-y)]">
          <ServiceStrip title={about.plan.title} items={services.items.map((item) => ({ icon: item.icon, title: item.title, href: detailHref(routes.services, item) }))} />
        </div>
      ) : null}

      <ServicesGrid services={services} />

      <PageInvite title={vacations.invite.title} button={vacations.invite.button} href={tripContactHref(content, "חופשה")} />
    </>
  );
}
