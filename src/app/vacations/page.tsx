import type { Metadata } from "next";
import { CtaBand, Section, SectionHeading, SplitHeading } from "@/components/sections/Blocks";
import { DialogTiles } from "@/components/sections/DialogTiles";
import { RegionsRow } from "@/components/sections/RegionsRow";
import { Testimonials } from "@/components/sections/Testimonials";
import { VacationsHero } from "@/components/sections/VacationsHero";
import { vacationsCta } from "@/content/vacations";
import { getPublished } from "@/lib/content";
import { defaults } from "@/lib/content/defaults";
import { categoryPhotos, changedDialogs, inspirationPhotos, israelPhotos, managedTiles, regionPhotos } from "@/lib/hires-media";
import { pageMetadata } from "@/lib/seo";
import { cn, container } from "@/lib/styles";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPublished("settings");
  return pageMetadata("/vacations", seo.vacations);
}

/** The site's section pattern on the white page: the centred heading and subline over the content. No bottom padding:
    the next section's top padding is the one gap. */
const section = cn("scroll-mt-24 pt-(--section-y)", container);
const head = "mb-xl flex flex-col items-center gap-s text-center";

/** E4-04: the tiles, dialogs and testimonials are the published content (getPublished). E6 U-E1: so are the hero, the
    headings, the dialog notice and the CTA band (`vacationsPage`); the links stay in code. */
export default async function VacationsPage() {
  const [categories, israel, places, testimonials, page] = await Promise.all([
    getPublished("vacationCategories"),
    getPublished("israelVacations"),
    getPublished("places"),
    getPublished("testimonials"),
    getPublished("vacationsPage"),
  ]);
  const { hero, headings, cta } = page;
  const copy = { vacationNotice: page.dialogNotice };
  const regions = places.filter((place) => place.kind === "region");
  const inspiration = places.filter((place) => place.kind === "inspiration");
  const placeDialogs = changedDialogs("place", places, defaults.places);
  return (
    <>
      <VacationsHero title={hero.title} intro={hero.intro} photo={hero.image} cards={hero.cards} actionLabel={hero.action} />
      {/* E6 review H2: a list the owner emptied (all hidden or deleted) hides its whole section, heading included. */}
      {categories.length > 0 && <Section labelledBy="categories-title" isBare>
        <SectionHeading id="categories-title">{headings.categories.title}</SectionHeading>
        <DialogTiles tiles={managedTiles(categories, categoryPhotos)} variant="photo" copy={copy} {...changedDialogs("vacation", categories, defaults.vacationCategories)} />
      </Section>}
      {/* Owner 2026-11-30: the page is "vacations in Israel and abroad". Owner photos per tile (2026-12-01). */}
      {israel.length > 0 && <section aria-labelledby="israel-title" className={section}>
        <div className={head}>
          <SplitHeading id="israel-title">{headings.israel.title}</SplitHeading>
          {headings.israel.intro ? <p className="text-small text-subtle">{headings.israel.intro}</p> : null}
        </div>
        <DialogTiles tiles={managedTiles(israel, israelPhotos)} variant="photo" copy={copy} {...changedDialogs("vacation", israel, defaults.israelVacations)} />
      </section>}
      <RegionsRow tiles={managedTiles(regions, regionPhotos)} heading={headings.regions} {...placeDialogs} />
      {/* Owner 2026-11-30: /destinations folds into this page; its inspiration row moves here (/destinations -> #inspiration). */}
      {inspiration.length > 0 && <section id="inspiration" aria-labelledby="inspiration-title" className={section}>
        <div className={head}>
          <SplitHeading id="inspiration-title">{headings.inspiration.title}</SplitHeading>
          {headings.inspiration.intro ? <p className="text-small text-subtle">{headings.inspiration.intro}</p> : null}
        </div>
        <DialogTiles tiles={managedTiles(inspiration, inspirationPhotos)} variant="photo" {...placeDialogs} />
      </section>}
      <Testimonials items={testimonials} heading={headings.testimonials} />
      <CtaBand title={cta.title} cta={cta.action} href={vacationsCta.action.href} />
    </>
  );
}
