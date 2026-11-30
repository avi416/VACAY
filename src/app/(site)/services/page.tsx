import type { Metadata } from "next";
import { CtaBand, RailCards, Statement } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { detailHref } from "@/lib/details";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.services.seo, routes.services);
}

export default async function ServicesPage() {
  const content = await getContent();
  const { services } = content;
  return (
    <>
      <section className="bg-ice pb-24 pt-36">
        <div className="shell">
          <Statement as="h1" eyebrow={services.pageEyebrow} title={services.title} text={services.intro} />
          <RailCards items={services.items} href={(item) => detailHref(routes.services, item)} />
        </div>
      </section>
      <CtaBand cta={services.cta} />
    </>
  );
}
