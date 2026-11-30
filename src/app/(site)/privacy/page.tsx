import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/LegalPage";
import { getContent } from "@/lib/content/get";
import { routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, { title: content.legal.privacy.title, description: "" }, routes.privacy);
}

export default async function PrivacyPage() {
  const content = await getContent();
  return <LegalPage doc={content.legal.privacy} business={content.settings.business} labels={content.legal.labels} />;
}
