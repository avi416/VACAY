import type { Metadata } from "next";
import Image from "next/image";
import { CtaBand, SplitHeading } from "@/components/sections/Blocks";
import { DialogTiles } from "@/components/sections/DialogTiles";
import { TileGrid } from "@/components/sections/TileGrid";
import { VacationsHero } from "@/components/sections/VacationsHero";
import { ExternalLink } from "@/components/sections/TripCard";
import { ChipList } from "@/components/ui/ChipList";
import { abroadMessage, cruisesCta } from "@/content/cruises";
import { waMe } from "@/content/site";
import { contactHref, dialogCopy } from "@/content/shared";
import { getPublished } from "@/lib/content";
import { defaults } from "@/lib/content/defaults";
import { changedDialogs, cruiseStylePhotos, managedTiles, routePhotos, withPhotos } from "@/lib/hires-media";
import { pageMetadata } from "@/lib/seo";
import { cn, container } from "@/lib/styles";
import { keepSeparator } from "@/lib/typography";
import styles from "./cruises.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPublished("settings");
  return pageMetadata("/cruises", seo.cruises);
}

const link = "inline-flex min-h-11 items-center text-teal underline underline-offset-4";
const section = cn("scroll-mt-24 pt-(--section-y)", container);
const head = "mb-xl flex flex-col items-center gap-s text-center";

/** E4-04: the style tiles with their dialogs and the cruise lists are the published content. E6 U-E1: so are the hero
    with its ship cards, the headings, the dialog lines and the CTA band (`cruisesPage`); the links stay in code. */
export default async function CruisesPage() {
  const [styleItems, extras, page, settings] = await Promise.all([getPublished("cruiseCategories"), getPublished("cruiseExtras"), getPublished("cruisesPage"), getPublished("settings")]);
  const { hero, headings, cta } = page;
  // The video shows only when it is complete (file, poster, description); otherwise the photo, as before.
  const video = hero.media === "video" && hero.video?.poster && hero.video.description?.trim()
    ? { file: hero.video.file, poster: hero.video.poster, description: hero.video.description } : undefined;
  const intro = (key: keyof typeof headings) => (headings[key].intro ? <p className="text-small text-subtle">{headings[key].intro}</p> : null);
  const routes = extras.routes.map(({ id, title, text, image, topic }) => ({ id, title, text, image, href: contactHref("קרוז", topic) }));
  return (
    <>
      <VacationsHero id="cruises-title" title={hero.title} intro={hero.intro} photo={hero.image} video={video} cards={hero.cards} href={cruisesCta.action.href} actionLabel={hero.action} />
      {/* E6 review H2: a list the owner emptied (all hidden or deleted) hides its whole section, heading included. */}
      {styleItems.length > 0 && <section aria-labelledby="styles-title" className={section}>
        <div className={head}>
          <SplitHeading id="styles-title">{headings.styles.title}</SplitHeading>
          {intro("styles")}
        </div>
        <DialogTiles tiles={managedTiles(styleItems, cruiseStylePhotos)} variant="photo" copy={{ seasonsTitle: page.seasonsTitle, cruiseHelp: page.cruiseHelp }} {...changedDialogs("cruise", styleItems, defaults.cruiseCategories)} />
      </section>}
      {routes.length > 0 && <section aria-labelledby="routes-title" className={section}>
        <div className={head}>
          <SplitHeading id="routes-title">{headings.routes.title}</SplitHeading>
          {intro("routes")}
        </div>
        {/* Client update 2026-12-02: the description under the photo, on the white card; the title stays on the photo. */}
        <TileGrid tiles={withPhotos(routes, routePhotos)} variant="photo" layout="row" text="below" />
      </section>}
      {/* Owner 2026-11-30: the site's section pattern (centred heading, centred subline, content below). */}
      <section aria-labelledby="abroad-title" className={cn(section, styles.pills)}>
        <div className={head}>
          <SplitHeading id="abroad-title">{headings.alreadyAbroad.title}</SplitHeading>
          <p className="max-w-[65ch] text-small text-subtle">{headings.alreadyAbroad.intro ?? extras.alreadyAbroad.text}</p>
        </div>
        {/* Client update 2026-12-02: a city opens WhatsApp directly (new tab), with the message about that city ready. */}
        <ChipList layout="flow" items={extras.alreadyAbroad.cities.map(({ name }) => ({ label: name, href: waMe(settings.whatsapp, abroadMessage(name)), external: true }))} />
      </section>
      <section aria-labelledby="future-title" className={section}>
        <div className={head}>
          <SplitHeading id="future-title">{keepSeparator(headings.future.title)}</SplitHeading>
          {intro("future")}
        </div>
        {/* Stacked, then side by side from xl (as why-VACAY and the FAQ on the home page); thin edge rules as the FAQ. */}
        <ul className="grid gap-xl xl:grid-cols-2">
          {extras.futureCruises.map((item) => (
            <li key={item.title} className="grid content-start gap-2xs border-t border-edge pt-s">
              <h3 className="text-h3 leading-(--text-h3--line-height) font-extrabold">{keepSeparator(item.title)}</h3>
              <p>{item.text}</p>
              <ExternalLink href={item.link.href} className={link}>{item.link.label}</ExternalLink>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="companies-title" className={section}>
        <div className={head}>
          <SplitHeading id="companies-title">{headings.companies.title}</SplitHeading>
          {intro("companies")}
        </div>
        {/* Owner 2026-11-30: logo cards (2 then 4 columns); a line without a logo yet shows its name in the same card.
            Client update 2026-12-02: a short description under the logo, in the same card; the logo is still the link. */}
        <ul className={styles.lines}>
          {extras.companies.map(({ name: label, url: href, logo, description }) => ({ label, href, logo, description })).map((item) => (
            <li key={item.href}>
              <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={`${item.label}, האתר הרשמי (${dialogCopy.newTab})`} className={styles.line}>
                {item.logo ? (
                  <Image src={item.logo.src} width={item.logo.width} height={item.logo.height} alt={item.logo.alt} lang="en" sizes="10rem" style={{ maxInlineSize: item.logo.width }} />
                ) : (
                  <span lang="en" dir="ltr">{item.label}</span>
                )}
              </a>
              {item.description ? <p className={styles.lineText}>{item.description}</p> : null}
            </li>
          ))}
        </ul>
      </section>
      {/* A plain list with thin top rules, as "הפלגות עתידיות" above: short tips read at a glance, no click to open. */}
      <section aria-labelledby="tips-title" className={section}>
        <div className={head}>
          <SplitHeading id="tips-title">{headings.tips.title}</SplitHeading>
          {intro("tips")}
        </div>
        <ul className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">
          {extras.tips.map((item) => (
            <li key={item.title} className="grid content-start gap-2xs border-t border-edge pt-s">
              <h3 className="text-h3 leading-(--text-h3--line-height) font-extrabold">{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <CtaBand title={cta.title} cta={cta.action} href={cruisesCta.action.href} />
    </>
  );
}
