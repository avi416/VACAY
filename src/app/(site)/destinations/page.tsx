import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHero } from "@/components/sections/shared";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { hrefByTitle } from "@/lib/details";
import { contactHref, routes } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.destinations.seo, routes.destinations);
}

const panel = "mx-auto max-w-6xl rounded-[1.5rem] bg-mint p-5 shadow-[0_12px_24px_rgb(1_50_80/0.14)] sm:p-9 lg:rounded-[1.75rem] lg:p-12";
const panelTitle = "text-metal text-center text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.15]";

/** Destinations and inspiration: regions of the world as white cards, then ideas to start from. */
export default async function DestinationsPage() {
  const content = await getContent();
  const { destinations } = content;

  return (
    <>
      <PageHero hero={destinations.hero} />

      {destinations.regions.items.length ? (
        <section className="bg-white py-8 sm:py-12">
          <div className="shell">
            <div className={panel}>
              {destinations.regions.title ? <Reveal><h2 className={panelTitle}>{destinations.regions.title}</h2></Reveal> : null}
              <ul className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:mt-9 lg:grid-cols-3">
                {destinations.regions.items.map((item, index) => (
                  <li key={index}>
                    <Reveal delay={(index % 3) * 80} className="h-full">
                      <Link href={hrefByTitle(content, item.title)}
                        className="card-zoom group flex h-full flex-col overflow-hidden rounded-[1.1rem] bg-white text-center shadow-[0_8px_24px_rgb(1_50_80/0.1)] ring-1 ring-[#05979b] transition-shadow hover:shadow-[0_14px_30px_rgb(1_50_80/0.16)]">
                        <span className="relative m-2 block aspect-[16/9] overflow-hidden rounded-xl bg-mint-200"><Photo image={item.image} sizes="(min-width: 1024px) 22rem, 45vw" /></span>
                        <span className="block px-3 pb-4 pt-1.5 sm:px-4">
                          <span className="block text-lg font-bold text-navy-800 sm:text-xl">{item.title}</span>
                          {item.text ? <span className="mt-1 block text-sm leading-snug text-slate sm:text-base">{item.text}</span> : null}
                        </span>
                      </Link>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {destinations.ideas.items.length ? (
        <section className="bg-white pb-8 sm:pb-12">
          <div className="shell">
            <div className={panel}>
              {destinations.ideas.title ? <Reveal><h2 className={panelTitle}>{destinations.ideas.title}</h2></Reveal> : null}
              {/* Each idea opens the questionnaire with the idea already written in. */}
              <ul className="mt-7 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:mt-9 lg:grid-cols-3">
                {destinations.ideas.items.map((item, index) => (
                  <li key={index}>
                    <Link href={contactHref(item.title)}
                      className="card-zoom group flex items-center gap-4 rounded-[1.1rem] bg-white p-2 pe-4 shadow-[0_8px_24px_rgb(1_50_80/0.08)] ring-1 ring-[#05979b] transition-shadow hover:shadow-[0_14px_30px_rgb(1_50_80/0.16)]">
                      <span className="relative block aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-lg bg-mint-200 sm:w-32"><Photo image={item.image} sizes="8rem" /></span>
                      <span className="flex-1 text-lg font-bold leading-tight text-navy-800">{item.title}</span>
                      <ArrowLeft className="size-5 shrink-0 text-teal-700 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
