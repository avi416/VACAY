import { SplitHeading } from "@/components/sections/Blocks";
import { DialogTiles, type DialogContent } from "@/components/sections/DialogTiles";
import type { Tile } from "@/content/shared";
import { vacationRegions } from "@/content/vacations";
import type { Heading } from "@/lib/content/pages-model";
import { cn, container } from "@/lib/styles";

/** "בחרו אזור וגלו את העולם" (owner 2026-11-30): the centred heading and intro over the six region photo tiles, each
    opening its region sheet. Shared by /vacations and /destinations. No bottom padding: the next section's
    top padding is the one gap. E4-04: the tiles (managed `places`, kind region) come from the page. E6 U-E1: so does the
    heading (`vacationsPage.headings.regions`); without it the static one. */
export function RegionsRow({ tiles, heading = vacationRegions, ...dialogs }: { tiles: Tile[]; heading?: Heading; contents?: Record<string, DialogContent> }) {
  if (tiles.length === 0) return null; // E6 review H2: no heading over an empty row
  return (
    <section aria-labelledby="regions-title" className={cn("scroll-mt-24 pt-(--section-y)", container)}>
      <div className="mb-xl flex flex-col items-center gap-s text-center">
        <SplitHeading id="regions-title">{heading.title}</SplitHeading>
        {heading.intro ? <p className="text-small text-subtle">{heading.intro}</p> : null}
      </div>
      <DialogTiles tiles={tiles} variant="photo" {...dialogs} />
    </section>
  );
}
