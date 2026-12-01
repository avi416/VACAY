/** Joins class names, skipping empty values. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/* Shared Tailwind class sets (design tokens live in globals.css @theme). */

/** Page container: up to 120rem, fluid gutter (design-spec layout rule 1); prose keeps its own readable line limits. */
export const container = "mx-auto w-full max-w-page px-(--page-gutter)";

/** Vertical rhythm of a section. */
export const sectionY = "py-(--section-y)";

/** Compact rhythm: CTA boxes, why-VACAY, benefits, services band, short cruise sections (design-spec v2.2 S5). */
export const sectionYCompact = "py-(--section-y-compact)";

/** Metallic heading gradient (tokens.json gradients.heading-metal). */
export const gradientText =
  "bg-(image:--gradient-heading-metal) bg-clip-text text-transparent";

/** Mist-to-gold gradient (tokens.json gradients.heading-soft). */
export const softGradientText =
  "bg-(image:--gradient-heading-soft) bg-clip-text text-transparent";

/** A cube (site-cubes-spec §1, owner 2026-11-30): a light-blue rounded surface on the white page, with the card shadow. */
export const cube = "rounded-card bg-(--cube-surface) shadow-(--cube-shadow)";

/** The one gap between cubes (site-cubes-spec §1.4). */
export const cubeGap = "mb-(--cube-gap)";

/** Card panel (contact, cruise panels): now a cube; the name is kept for its callers. */
export const glassCard = cube;

/** Section title: large, centered, metallic. */
export const sectionTitle = cn(
  "mx-auto w-fit max-w-full text-center text-h2 font-extrabold text-balance",
  gradientText,
);

/** Lead paragraph. */
export const lead = "text-lead text-muted";

/** Body copy. */
export const body = "text-body";

/** Outline numerals (decorative); the size (text-h1 / text-h2) is set where they are used. */
export const outlineNumber =
  "leading-none font-black text-transparent [-webkit-text-stroke:1.5px_var(--color-gold)]";
