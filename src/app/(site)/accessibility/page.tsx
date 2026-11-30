import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/LegalPage";
import { getContent } from "@/lib/content/get";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, { title: content.legal.accessibility.title, description: "" }, routes.accessibility);
}

export default async function AccessibilityPage() {
  const content = await getContent();
  return <LegalPage doc={content.legal.accessibility} business={content.settings.business} labels={content.legal.labels} />;
}
