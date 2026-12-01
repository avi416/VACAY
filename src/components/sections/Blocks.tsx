import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { cn, container, cube, cubeGap, gradientText, lead, sectionTitle, sectionY } from "@/lib/styles";
import whyBand from "./why-band.module.css";

type SectionProps = { id?: string; labelledBy?: string; className?: string; children: ReactNode; isBare?: boolean };

/** A section in the container, one cube gap below it (site-cubes-spec §2): by default a white cube around the content;
    `isBare` for a section whose content is already cubes (its heading sits on the page). */
export function Section({ id, labelledBy, className, children, isBare = false }: SectionProps) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("relative isolate scroll-mt-24", container, cubeGap, className)}>
      <div className={isBare ? undefined : cn(cube, "p-(--cube-pad-text)")}>{children}</div>
    </section>
  );
}

/** Centred metallic section title. */
export function SectionHeading({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn(sectionTitle, "mb-xl", !children && "sr-only", className)}>
      {children || "מידע נוסף"}
    </h2>
  );
}

/** A split: heading column (5) and content column (7); stacks below the md breakpoint (48rem). */
export function Split({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-xl md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex min-w-0 flex-col gap-m">{aside}</div>
      <div className="flex min-w-0 flex-col gap-m">{children}</div>
    </div>
  );
}

/** Start-aligned metallic heading for split layouts. */
export function SplitHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className={cn("w-fit max-w-full text-h2 leading-[1.08] font-extrabold text-balance", gradientText, !children && "sr-only")}>
      {children || "מידע נוסף"}
    </h2>
  );
}

type CtaBandProps = { title: string; text?: ReactNode; cta?: string; href?: string; points?: string[] };

/** The closing call to action of inner pages: a centred heading and button on the white page, no panel or shadow
    (owner 2026-11-30, /vacations; shared by every inner page).
    With `points` (home why-VACAY, owner 2026-11-30): a text section on the page, no surface, start-aligned, the points
    as a 2x2 checklist (why-band.module.css). */
export function CtaBand({ title, text, cta = "בואו נדבר", href = "/contact", points }: CtaBandProps) {
  if (!title) return null;
  if (points?.length) {
    return (
      // Only the home page passes points; its row wrapper (page.tsx) owns the container and sectionY.
      <section aria-labelledby="cta-title">
        <div className={whyBand.why}>
          <h2 id="cta-title" className={whyBand.title}>{title}</h2>
          {text ? <p className={whyBand.text}>{text}</p> : null}
          <ul className={whyBand.list}>
            {points.map((point) => (
              <li key={point} className={whyBand.item}>
                <span className={whyBand.mark} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                {point}
              </li>
            ))}
          </ul>
          <ButtonLink href={href}>{cta}</ButtonLink>
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby="cta-title" className={cn(container, sectionY)}>
      <div className="flex flex-col items-center gap-m text-center">
        <h2 id="cta-title" className={cn("w-fit max-w-full text-h2 leading-[1.08] font-extrabold text-balance", gradientText)}>
          {title}
        </h2>
        {text ? <p className={lead}>{text}</p> : null}
        <ButtonLink href={href} className="mt-2xs">
          {cta}
        </ButtonLink>
      </div>
    </section>
  );
}
