"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";
import { ArrowLeft } from "lucide-react";
import type { ImageValue } from "@/lib/content/fields";

export type PreviewRow = { title: string; text: string; href: string; image: ImageValue };

/** Rows of links; on a desktop, the photograph of the hovered row floats beside the pointer. */
export function PreviewList({ rows }: { rows: PreviewRow[] }) {
  const [active, setActive] = useState(-1);
  const preview = useRef<HTMLDivElement>(null);

  function follow(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !preview.current) return;
    // Sits to the left of the pointer, the free side of a right-to-left row.
    preview.current.style.transform = `translate3d(${event.clientX - 340}px, ${event.clientY - 130}px, 0)`;
  }

  return (
    <div onPointerMove={follow} onPointerLeave={() => setActive(-1)}>
      <ul className="border-t border-navy-800/20">
        {rows.map((row, index) => (
          <li key={index} className="border-b border-navy-800/20">
            <Link href={row.href} onPointerEnter={(event) => { if (event.pointerType === "mouse") setActive(index); }} onFocus={() => setActive(-1)}
              className="group grid items-baseline gap-x-8 gap-y-1 py-7 transition-[padding] duration-500 hover:ps-4 lg:grid-cols-[4rem_1fr_1.2fr_auto] lg:py-9">
              <span className="text-sm font-semibold tabular-nums text-teal-700">{String(index + 1).padStart(2, "0")}</span>
              <span className="font-display text-4xl text-navy-800 transition-colors duration-300 group-hover:text-teal-700 lg:text-5xl">{row.title}</span>
              <span className="text-lg leading-relaxed text-slate">{row.text}</span>
              <ArrowLeft className="hidden size-6 self-center text-navy-800 opacity-30 transition-[opacity,transform] duration-300 group-hover:-translate-x-2 group-hover:opacity-100 lg:block" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <div ref={preview} aria-hidden="true" className={`pointer-events-none fixed left-0 top-0 z-40 hidden h-64 w-80 overflow-hidden rounded-sm bg-foam shadow-[0_30px_60px_-20px_rgb(2_20_33/0.55)] transition-opacity duration-300 lg:block ${active >= 0 ? "opacity-100" : "opacity-0"}`}>
        {rows.map((row, index) => row.image.src ? (
          <Image key={index} src={row.image.src} alt="" fill sizes="320px" className={`object-cover transition-opacity duration-500 ${index === active ? "opacity-100" : "opacity-0"}`} />
        ) : null)}
      </div>
    </div>
  );
}
