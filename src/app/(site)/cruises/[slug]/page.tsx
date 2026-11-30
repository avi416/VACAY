import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailPage } from "@/components/sections/DetailPage";
import { getContent } from "@/lib/content/get";
import { detailSlugs, findDetail } from "@/lib/details";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/cruises/[slug]">;

/** Pages that exist at build time are prerendered; one added later from the admin is rendered on its first visit. */
export async function generateStaticParams() {
  return detailSlugs(await getContent(), routes.cruises).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, content] = await Promise.all([params, getContent()]);
  const found = findDetail(content, routes.cruises, slug);
  if (!found) return {};
  return pageMetadata(content, { title: `קרוז: ${found.item.title}`, description: found.item.lead || found.item.text }, `${routes.cruises}/${encodeURIComponent(slug)}`);
}

async function Detail({ params }: Pick<Props, "params">) {
  const [{ slug }, content] = await Promise.all([params, getContent()]);
  const found = findDetail(content, routes.cruises, slug);
  if (!found) notFound();
  return (
    <DetailPage item={found.item} siblings={found.siblings} base={routes.cruises} parentLabel={content.settings.navigation.cruises}
      topic={`קרוז: ${found.item.title}`} cta={content.cruises.cta} labels={content.ui.detail} homeLabel={content.settings.navigation.home} />
  );
}

export default function CruiseDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-ice" />}>
      <Detail params={params} />
    </Suspense>
  );
}
