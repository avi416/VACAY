"use client";
// One row of a section (P-D7, the parallel admin's look): a heading whose button opens the row (aria-expanded), and the
// fields under it. The fields stay mounted while closed (`hidden`), so the search can reach them: it clicks the button
// that controls the hidden part (AdminSearch reveal()).
import { type ReactNode, useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/styles";

/** `bare`: a <div>, not a labelled <section> (a Drill inside owns its own h3 sections, which must not nest in an h3). */
type Props = { title: string; children: ReactNode; level?: 2 | 3; onOpen?: () => void; className?: string; bare?: boolean };

export function Row({ title, children, level = 3, onOpen, className, bare }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const Heading = level === 2 ? "h2" : "h3";
  const Box = bare ? "div" : "section";
  return (
    <Box aria-labelledby={bare ? undefined : `${id}-title`} className={cn("rounded-media border border-edge/40 bg-white", className)}>
      <Heading id={`${id}-title`} className="text-h4 font-bold text-mist">
        <button
          type="button" aria-expanded={open} aria-controls={`${id}-body`}
          className="flex min-h-12 w-full items-center gap-s rounded-media px-m py-s text-start hover:bg-(--cube-surface)"
          onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}
        >
          <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-teal transition-transform duration-200 ease-out motion-reduce:transition-none", open && "rotate-180")} />
          {title}
        </button>
      </Heading>
      <div id={`${id}-body`} hidden={!open} className="flex flex-col gap-m border-t border-edge/40 p-m">
        {children}
      </div>
    </Box>
  );
}
