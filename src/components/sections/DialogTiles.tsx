"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/Button";
import { ChipList } from "@/components/ui/ChipList";
import type { HeadingLevel, TileVariant } from "@/components/ui/TileCard";
import { TripDialog } from "@/components/ui/TripDialog";
import { DialogDataView, useDialogData } from "@/components/ui/useDialogData";
import { dialogCopy, type CruiseDialog, type DialogId, type ImageRef, type PlaceDialog, type ServiceDialog, type Tile, type TripCardData, type VacationDialog } from "@/content/shared";
import type { DialogEntry, DialogGroup } from "@/lib/content/types";
import { dialogFromHash, setDialogHash } from "@/lib/dialog-hash";
import { lead } from "@/lib/styles";
import { keepSeparator } from "@/lib/typography";
import cards from "./dialog-cards.module.css";
import { ShipCard } from "./ShipCard";
import { TileGrid } from "./TileGrid";
import { DialogItems, type DialogItem } from "./DialogItems";
import { ExternalLink, TripCard, whatsappRequestHref } from "./TripCard";
import { useWhatsapp } from "./WhatsappSettings";

/** A managed window as the site gets it (changedDialogs): every entry has its photo (the placeholder when none). */
export type ManagedDialogView = Omit<VacationDialog, "cards" | "request"> & {
  groups: (Omit<DialogGroup, "entries"> & { entries: (DialogEntry & { image: ImageRef })[] })[];
};

/** E6 U-E1: the page's dialog lines (`vacationsPage.dialogNotice`, `cruisesPage.seasonsTitle` / `cruiseHelp`); a missing one keeps dialogCopy. */
export type DialogCopy = { vacationNotice?: string; seasonsTitle?: string; cruiseHelp?: string };

export type DialogContent =
  | { kind: "vacation"; data: VacationDialog | ManagedDialogView }
  | { kind: "cruise"; data: CruiseDialog }
  | { kind: "place"; data: PlaceDialog }
  // Client update 2026-12-02: always inline (`contents`), never a lazy chunk.
  | { kind: "service"; data: ServiceDialog };

/** One chunk per vacation category (literal paths, so the bundler splits them). */
export const vacationModules: Record<string, () => Promise<{ dialog: VacationDialog }>> = {
  city: () => import("@/content/dialogs/vacation-city"),
  beach: () => import("@/content/dialogs/vacation-beach"),
  ski: () => import("@/content/dialogs/vacation-ski"),
  couple: () => import("@/content/dialogs/vacation-couple"),
  family: () => import("@/content/dialogs/vacation-family"),
  event: () => import("@/content/dialogs/vacation-event"),
};

function pick<T>(record: Record<string, T>, key: string, id: string): T {
  if (!Object.hasOwn(record, key)) throw new Error(`Unknown dialog "${id}".`);
  return record[key];
}

/** Module-level loader for `useDialogData`: vacation-* one chunk each; ships, countries and regions one chunk each. */
export async function loadDialog(id: string): Promise<DialogContent> {
  const split = id.indexOf("-");
  const prefix = id.slice(0, split);
  const key = id.slice(split + 1);
  switch (prefix) {
    case "vacation":
      // The six Israel destinations share one chunk (`vacation-israel-<place>`).
      if (key.startsWith("israel-")) return { kind: "vacation", data: pick((await import("@/content/dialogs/vacation-israel")).israelDialogs, key.slice("israel-".length), id) };
      return { kind: "vacation", data: (await pick(vacationModules, key, id)()).dialog };
    case "cruise":
      return { kind: "cruise", data: pick((await import("@/content/dialogs/ships")).cruiseDialogs, key, id) };
    case "country":
      return { kind: "place", data: pick((await import("@/content/dialogs/countries")).countries, key, id) };
    case "region": {
      const { regions, inspiration } = await import("@/content/dialogs/regions");
      return { kind: "place", data: pick({ ...regions, ...inspiration }, key, id) };
    }
    default:
      throw new Error(`Unknown dialog "${id}".`);
  }
}

/** Ski cards grouped by country in first-seen order; null when no card has a group. */
export function groupCards(cards: TripCardData[]): [string, TripCardData[]][] | null {
  if (!cards.some((card) => card.group)) return null;
  const groups = new Map<string, TripCardData[]>();
  for (const card of cards) {
    const group = card.group ?? "";
    groups.set(group, [...(groups.get(group) ?? []), card]);
  }
  return [...groups];
}

/** One item of a window's view: a trip card; `ctaTopic` is the WhatsApp topic (empty = the title). */
export type ViewEntry = Omit<TripCardData, "group"> & { ctaTopic?: string };
/** `title` "" = no heading. */
export type ViewGroup = { id: string; title: string; entries: ViewEntry[] };

const byOrder = <T extends { order: number }>(items: readonly T[]) => [...items].sort((a, b) => a.order - b.order);

/**
 * E6 U-C: the one group -> items view of a window. Static files (`cards`): groupCards order, else one unnamed group.
 * Managed (`groups`): by `order`, hidden groups and items dropped, and a group left with no item is not shown.
 */
export function groupsOf(dialog: VacationDialog | ManagedDialogView): ViewGroup[] {
  if (!("groups" in dialog)) return (groupCards(dialog.cards) ?? [["", dialog.cards]]).map(([title, entries]) => ({ id: title, title, entries }));
  return byOrder(dialog.groups.filter((group) => group.visible))
    .map((group) => ({ id: group.id, title: group.title, entries: byOrder(group.entries.filter((entry) => entry.visible)) }))
    .filter((group) => group.entries.length > 0);
}

/** The dialog title is an h3 (the page has its h2s) at the section-heading size (h2, as "שאלות נפוצות"), in the dark text colour. */
// E5 S2: a short gold line under the title at the inline start (a border, so forced colours keep it visible).
const titleClass = "text-h2 leading-(--text-h2--line-height) font-extrabold text-mist after:block after:w-(--space-xl) after:mt-(--space-2xs) after:border-b-2 after:border-accent-gold text-balance";
const groupClass = "text-h4 leading-(--text-h4--line-height) font-extrabold text-mist";
/** The intro under the title: secondary text colour, a readable line length. */
const introClass = `${lead} max-w-[65ch]`;

/** A photo at most its natural width, centred (margin-inline: auto); never upscaled (design-spec Imagery, v2.2 M7). */
function Photo({ image, max }: { image: ImageRef; max: number }) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      sizes={`(max-width: ${max}px) 100vw, ${max}px`}
      className="mx-auto block h-auto w-full rounded-media border border-brass object-cover"
      style={{ maxInlineSize: max }}
    />
  );
}

/** A trip card as a grid item: the photo card, and its TripCard details (h4 under the dialog's h3). */
const tripItem = (card: ViewEntry): DialogItem => ({
  key: card.id, title: keepSeparator(card.titleHe), text: card.summary, image: card.image,
  details: <TripCard card={card} headingLevel={4} />,
});

function VacationBody({ dialog, titleId, notice }: { dialog: VacationDialog | ManagedDialogView; titleId: string; notice: string }) {
  // No cover photo: the tile that opened the dialog already showed it (design-spec v2.2 M7).
  // E5b: one group per ski country (h4), else one unnamed group; a card opens its details inside the dialog.
  const groups = groupsOf(dialog).map(({ id, title, entries }) => ({ id, heading: title, items: entries.map(tripItem) }));
  return (
    <>
      <h3 id={titleId} className={titleClass}>{dialog.title}</h3>
      <DialogItems
        groups={groups}
        before={<p className={introClass}>{dialog.intro}</p>}
        after={
          <>
            {dialog.noteTitle ? <h4 className={groupClass}>{dialog.noteTitle}</h4> : null}
            {dialog.note ? <p>{dialog.note}</p> : null}
            {dialog.extra ? <p>{dialog.extra}</p> : null}
            <p className="rounded-card border border-edge p-s text-small text-muted">{notice}</p>
          </>
        }
      />
    </>
  );
}

function CruiseBody({ dialog, title, titleId, copy }: { dialog: CruiseDialog; title: string; titleId: string; copy: Required<DialogCopy> }) {
  // E5b: the ships follow the same pattern: a photo card each, its ShipCard details inside the dialog.
  const items = dialog.ships.map((ship): DialogItem => ({
    key: ship.id, title: <bdi lang="en">{ship.name}</bdi>, text: ship.company, image: ship.image,
    details: <ShipCard ship={ship} headingLevel={4} />,
  }));
  return (
    <>
      <h3 id={titleId} className={titleClass}>{title}</h3>
      <DialogItems
        groups={items.length ? [{ items }] : []}
        before={<p className={introClass}>{dialog.intro}</p>}
        after={
          <>
            {/* A text-only window (organized and kosher cruises) has no ships and no seasons text. */}
            {dialog.seasons.trim() ? <><h4 className={groupClass}>{copy.seasonsTitle}</h4><p>{dialog.seasons}</p></> : null}
            <p className={lead}>{copy.cruiseHelp}</p>
          </>
        }
      />
    </>
  );
}

function PlaceBody({ dialog, label, titleId }: { dialog: PlaceDialog; label: string; titleId: string }) {
  const request = label === dialog.title ? label : `${label} – ${dialog.title}`;
  const wa = useWhatsapp();
  return (
    <>
      <Photo image={dialog.image} max={dialog.image.width} />
      <h3 id={titleId} className={titleClass}>{dialog.title}</h3>
      <p>{dialog.text}</p>
      <ExternalLink href={whatsappRequestHref("יעד", request, wa)} className={buttonClass("primary", "justify-self-start", "compact")}>
        {dialogCopy.placeCta}
      </ExternalLink>
    </>
  );
}

/** A home service window: its title and text. Its button ("בקשו הצעה מותאמת") is the dialog's bottom bar (DialogHost). */
function ServiceBody({ dialog, titleId }: { dialog: ServiceDialog; titleId: string }) {
  return (
    <>
      <h3 id={titleId} className={titleClass}>{dialog.title}</h3>
      <p className="max-w-[65ch]">{dialog.text}</p>
    </>
  );
}

export function DialogBody({ content, label, titleId, copy }: { content: DialogContent; label: string; titleId: string; copy?: DialogCopy }): ReactNode {
  const lines = { ...dialogCopy, ...copy };
  if (content.kind === "service") return <ServiceBody dialog={content.data} titleId={titleId} />;
  if (content.kind === "vacation") return <VacationBody dialog={content.data} titleId={titleId} notice={lines.vacationNotice} />;
  if (content.kind === "cruise") return <CruiseBody dialog={content.data} title={label} titleId={titleId} copy={lines} />;
  return <PlaceBody dialog={content.data} label={label} titleId={titleId} />;
}

type Opened = { id: DialogId; label: string };

/** The dialog with its lazy data. Until the data is ready the opener's label is the h3 that names the dialog (TC-E1-501). */
function DialogHost({ opened, onClose, contents, copy }: { opened: Opened | null; onClose: () => void; contents?: Record<string, DialogContent>; copy?: DialogCopy }) {
  const titleId = useId();
  // The last opened dialog stays as content while the modal fades out (ordering-menu ProductDialog `shown`).
  const [last, setLast] = useState(opened);
  if (opened && opened !== last) setLast(opened);
  const shown = opened ?? last;
  // E4-04: a managed (edited) dialog body comes inline from the page; the others keep their lazy chunk.
  const state = useDialogData(shown?.id ?? null, (id) => (contents && Object.hasOwn(contents, id) ? Promise.resolve(contents[id]) : loadDialog(id)));
  // A service window comes inline, so its button is known at once (no WhatsApp bar flashing first).
  const inline = shown && contents && Object.hasOwn(contents, shown.id) ? contents[shown.id] : null;
  const action = inline?.kind === "service" ? { label: dialogCopy.serviceCta, href: inline.data.href } : undefined;
  return (
    <TripDialog open={opened !== null} onClose={onClose} labelledBy={titleId} name={shown?.label} action={action}>
      {shown ? (
        <div className={`grid gap-m ${cards.frame}`}>
          {state.status === "ready" ? null : <h3 id={titleId} className={titleClass}>{shown.label}</h3>}
          <DialogDataView state={state}>{(content) => <DialogBody content={content} label={shown.label} titleId={titleId} copy={copy} />}</DialogDataView>
        </div>
      ) : null}
    </TripDialog>
  );
}

/** Tiles that open a dialog (vacation categories, cruise styles, regions, inspiration). */
export function DialogTiles({ tiles, level = 3, variant, contents, copy }: { tiles: Tile[]; level?: HeadingLevel; variant: TileVariant; contents?: Record<string, DialogContent>; copy?: DialogCopy }) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const closed = useRef<DialogId | null>(null);
  const ids = tiles.flatMap((tile) => (tile.dialog ? [tile.dialog] : []));
  const idList = ids.join(" ");
  const show = (dialog: DialogId) => setOpened({ id: dialog, label: tiles.find((tile) => tile.dialog === dialog)?.title ?? "" });
  // P-D2: opening and closing replace the hash (no history entry, so Back never reopens a dialog).
  const open = (dialog: DialogId) => { setDialogHash(dialog); show(dialog); };
  const close = () => {
    if (opened && window.location.hash === `#${opened.id}`) setDialogHash(null);
    closed.current = opened?.id ?? null;
    setOpened(null);
  };
  // P-D2: `#<dialog id>` of one of these tiles opens it on load and on hashchange; any other hash is ignored.
  useEffect(() => {
    const known = idList.split(" ") as DialogId[];
    const sync = () => {
      const dialog = dialogFromHash(window.location.hash, known);
      if (dialog) setOpened((current) => (current?.id === dialog ? current : { id: dialog, label: tiles.find((tile) => tile.dialog === dialog)?.title ?? "" }));
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by the id list; titles come with the same tiles
  }, [idList]);
  // After TripDialog's own focus return (a child cleanup runs first): the closed dialog's tile, also when the hash opened it.
  useEffect(() => {
    const index = closed.current ? ids.indexOf(closed.current) : -1;
    closed.current = null;
    if (!opened && index >= 0) grid.current?.querySelectorAll<HTMLElement>('button[aria-haspopup="dialog"]')[index]?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the dialog opens or closes
  }, [opened]);
  return (
    <>
      {/* Photo tiles are the home explore row (owner 2026-11-30); mats and thumbs keep their grids. `contents`: no box. */}
      <div ref={grid} className="contents">
        <TileGrid tiles={tiles} level={level} variant={variant} onOpen={open} layout={variant === "photo" ? "row" : undefined} />
      </div>
      <DialogHost opened={opened} onClose={close} contents={contents} copy={copy} />
    </>
  );
}

/** Chips that open a place dialog (the leading destinations on /vacations). */
export function DialogChips({ chips }: { chips: { label: string; dialog: DialogId }[] }) {
  const [opened, setOpened] = useState<Opened | null>(null);
  return (
    <>
      <ChipList layout="six" items={chips.map(({ label, dialog }) => ({ label, onOpen: () => setOpened({ id: dialog, label }) }))} />
      <DialogHost opened={opened} onClose={() => setOpened(null)} />
    </>
  );
}
