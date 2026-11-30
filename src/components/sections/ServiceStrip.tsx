"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/lib/content/model";

type Item = { icon: IconName; title: string; href: string };

/** How many times the list repeats in each run, so a run is wider than any screen and the loop has no gap. */
const REPEAT = 3;

/**
 * A slightly tilted band of services that moves slowly sideways. It stops on hover or with the button,
 * and stands still for visitors who asked for less motion.
 */
export function ServiceStrip({ items }: { items: Item[] }) {
  const [paused, setPaused] = useState(false);
  const id = useId();
  if (!items.length) return null;

  const run = (copy: number) => (
    <ul className="flex shrink-0 items-center" aria-hidden={copy > 0 ? true : undefined} inert={copy > 0 ? true : undefined}>
      {Array.from({ length: REPEAT }, (_, round) => items.map((item, index) => (
        <li key={`${round}-${index}`} aria-hidden={round > 0 ? true : undefined}>
          <Link href={item.href} tabIndex={copy > 0 || round > 0 ? -1 : undefined}
            className="inline-flex items-center gap-1.5 whitespace-nowrap px-5 py-2 font-semibold text-navy-800 transition-colors hover:text-teal-700">
            <Icon name={item.icon} className="size-[1.1rem] text-teal-700" />{item.title}
          </Link>
        </li>
      )))}
    </ul>
  );

  return (
    <div className="overflow-hidden py-5 sm:py-7">
      <div className="-mx-4 flex -rotate-[1.2deg] items-center bg-mint-200">
        <div className="min-w-0 flex-1 overflow-hidden">
          <div id={id} data-paused={paused} className="strip-track flex w-max">
            {run(0)}
            {run(1)}
          </div>
        </div>
        {/* The pause button sits at the left end of the band. */}
        <button type="button" onClick={() => setPaused((value) => !value)} aria-controls={id} aria-pressed={paused}
          aria-label={paused ? "הפעלת התנועה" : "עצירת התנועה"}
          className="relative z-10 mx-5 my-1.5 grid size-8 shrink-0 place-items-center rounded-full bg-navy-800 text-white transition-colors hover:bg-teal-700">
          {paused ? <Play className="size-3.5 fill-current" aria-hidden="true" /> : <Pause className="size-3.5 fill-current" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
