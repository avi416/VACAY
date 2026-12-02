import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { homeWhy, homeWorlds } from "@/content/home";
import { contactHref, type DialogId, type ImageRef } from "@/content/shared";
import { ButtonArrow } from "@/components/ui/Button";
import { BenefitsStrip } from "@/components/sections/BenefitsStrip";
import { CtaBand, SplitHeading } from "@/components/sections/Blocks";
import { DialogTiles, type DialogContent } from "@/components/sections/DialogTiles";
import { Faq } from "@/components/sections/Faq";
import { HomeHero } from "@/components/sections/HomeHero";
import { ServiceStrip } from "@/components/sections/ServiceStrip";
import { TileGrid } from "@/components/sections/TileGrid";
import { getPublished } from "@/lib/content";
import { cn, container, gradientText, sectionY, sectionYCompact } from "@/lib/styles";
import { homeServicePhotos, homeTilePhotos, withPhotos, worldsPhotos } from "@/lib/hires-media";
import { pageMetadata } from "@/lib/seo";

// The TravelAgency JSON-LD is emitted once for every page by the root layout (organizationJsonLd).
export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPublished("settings");
  return pageMetadata("/", { description: seo.home.description });
}

// IMG-HIRES (design-spec v2.3): sharp library photos replace the small tiles (mapping: lib/hires-media); credits: /legal#photo-credits.

const rowSection = cn("scroll-mt-24 pt-(--section-y)", container);
const rowHeading = "mb-xl flex flex-col items-center gap-s text-center";

/** `/` (owner 2026-12-01): hero, services band (no title), two worlds, explore tiles, everything for the trip, about, why VACAY + FAQ, benefits (right above the footer). */
/** E4-04: about, why-VACAY and the FAQ are the published `home` content; E4-13b: the hero too (title, subtitle, slides). */
/** E6 U-D: the worlds cards, services band, explore row, about photo, why-VACAY button, FAQ title and benefits are the
    published `homePage` (hidden items already dropped by getPublished); links are built in code (contactHref). */
export default async function HomePage() {
  const [{ hero, about, why, faq }, page] = await Promise.all([getPublished("home"), getPublished("homePage")]);
  const services = page.services.map(({ id, icon, label, type, topic }) => ({ id, icon, label, href: contactHref(type, topic) }));
  const exploreTiles = page.explore.tiles.map(({ id, title, text, image, type, topic }) => ({ id, title, text, image, href: contactHref(type, topic) }));
  const benefits = page.benefits.map(({ icon, text }) => ({ icon, text }));
  // Client update 2026-12-02: a service tile with a window title and text opens the window (a <button>); its button there
  // leads where the tile led. Without them the tile is the link to the form, as before.
  const trip = page.tripServices;
  const serviceWindows: Record<string, DialogContent> = {};
  const tripTiles = (trip?.tiles ?? []).map(({ id, title, text, image, type, topic, dialogTitle, dialogText }) => {
    const tile: { id: string; title: string; text?: string; image?: ImageRef } = { id, title, text, image };
    const href = contactHref(type, topic);
    if (!dialogTitle || !dialogText) return { ...tile, href };
    const dialog: DialogId = `service-${id}`;
    serviceWindows[dialog] = { kind: "service", data: { title: dialogTitle, text: dialogText, href } };
    return { ...tile, dialog };
  });
  return (
    <>
      <HomeHero hero={hero} features={page.features} />
      {/* Owner 2026-12-01: the moving services band comes right under the hero, without a title (each link to /contact prefilled). */}
      <div id="services" className="scroll-mt-24">
        <ServiceStrip items={services} />
      </div>
      {/* Owner 2026-12-01: "two worlds" on the white page (owner: no tint); text at the inline start (right in RTL), two staggered
          decorative portraits beside it; fluid (flex-wrap, no breakpoint): text first, then the pair side by side. */}
      <section aria-labelledby="worlds-title">
        <div className={cn(container, sectionY, "flex flex-wrap items-center gap-xl")}>
          <div className="flex flex-[999_1_22rem] flex-col items-start gap-m">
            <h2 id="worlds-title" className={cn("max-w-[18ch] text-h1 leading-[1.08] font-extrabold text-balance", gradientText)}>{homeWorlds.title}</h2>
            <p className="max-w-[50ch] text-lead text-muted">{homeWorlds.text}</p>
            <Link href={homeWorlds.action.href} className="inline-flex min-h-11 items-center gap-2xs text-body font-bold text-mist underline decoration-4 decoration-gold underline-offset-8 hover:text-teal">
              {homeWorlds.action.label}
              <ButtonArrow />
            </Link>
          </div>
          <div className="mx-auto flex w-full max-w-[36rem] flex-[1_1_30rem] items-start gap-s">
            {worldsPhotos.map((photo, i) => (
              <Image
                key={photo.src}
                src={photo.src}
                alt=""
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 40rem) 45vw, 18rem"
                className={cn("h-auto w-1/2 min-w-0 rounded-card", i === 0 ? "mb-xl" : "mt-xl")}
                style={{ maxInlineSize: photo.width }}
              />
            ))}
          </div>
        </div>
      </section>
      {/* Owner 2026-11-30: the /vacations row look (centred heading + intro, six photo tiles with a subtitle); the
          tiles link to /contact prefilled by tile (no sheets). */}
      {exploreTiles.length > 0 && <section aria-labelledby="explore-title" className={rowSection}>
        <div className={rowHeading}>
          <SplitHeading id="explore-title">{page.explore.title}</SplitHeading>
          {page.explore.intro && <p className="text-small text-subtle">{page.explore.intro}</p>}
        </div>
        <TileGrid tiles={withPhotos(exploreTiles, homeTilePhotos)} variant="photo" layout="row" />
      </section>}
      {/* Owner 2026-12-01: everything for the trip, the explore row look. Client update 2026-12-02: managed (`homePage`),
          and a tile with its own window opens it; the others open /contact prefilled. */}
      {trip && tripTiles.length > 0 && <section aria-labelledby="trip-services-title" className={rowSection}>
        <div className={rowHeading}>
          <SplitHeading id="trip-services-title">{trip.title}</SplitHeading>
          {trip.intro && <p className="text-small text-subtle">{trip.intro}</p>}
        </div>
        <DialogTiles tiles={withPhotos(tripTiles, homeServicePhotos)} variant="photo" contents={serviceWindows} />
      </section>}
      {/* Owner 2026-11-30: the former /about page as a home section (/about redirects here), on the white page. */}
      <section id="about" aria-labelledby="about-title" className={rowSection}>
        {/* Owner 2026-12-01: the photo beside the text, first in DOM so it sits at the inline start (right in RTL) and
            above the text once the row wraps; fluid (flex-wrap, no breakpoint), rounded like the other photos.
            Owner 2026-12-01: the photo a bit larger (24rem), and the heading moves into the text column beside it. */}
        <div className="flex flex-wrap items-center justify-center gap-xl">
          <Image
            src={page.aboutImage.src}
            alt={page.aboutImage.alt}
            width={page.aboutImage.width}
            height={page.aboutImage.height}
            sizes="(max-width: 28rem) 100vw, 24rem"
            className="h-auto w-full max-w-[24rem] flex-[1_1_20rem] rounded-card"
          />
          <div className="flex max-w-[65ch] flex-[999_1_22rem] flex-col gap-m text-body">
            <SplitHeading id="about-title">{about.title}</SplitHeading>
            {about.paragraphs.map((text) => <p key={text}>{text}</p>)}
          </div>
        </div>
      </section>
      {/* Owner 2026-11-30: why-VACAY and the FAQ side by side from xl (80rem, the project breakpoint; TC-E1-807), stacked below; one sectionY for both. 1.15fr / 1fr: each why-VACAY point stays on one line (owner); the FAQ answers wrap freely. */}
      <div className={`${container} ${sectionY} grid items-start gap-2xl xl:grid-cols-[1.15fr_1fr]`}>
        <CtaBand title={why.title} text={why.text} cta={page.whyAction} href={homeWhy.action.href} points={why.points} />
        <Faq title={page.faqTitle} items={faq} />
      </div>
      {/* Owner 2026-11-30: the benefits strip right above the footer (was right after the hero). */}
      <div className={`${container} ${sectionYCompact}`}>
        <BenefitsStrip items={benefits} />
      </div>
    </>
  );
}
