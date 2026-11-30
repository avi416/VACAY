import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import type { ImageValue } from "@/lib/content/fields";
import type { IconName } from "@/lib/content/model";

export type PreviewRow = { title: string; text: string; href: string; image: ImageValue; icon: IconName };

/** Service rows: a photograph, a large name and a line of text. The whole row fills with navy under the pointer. */
export function PreviewList({ rows }: { rows: PreviewRow[] }) {
  return (
    <ul className="swipe grid gap-4 lg:grid-cols-2">
      {rows.map((row, index) => (
        <li key={index}>
          <Link href={row.href} className="card-zoom group relative flex h-full flex-col items-stretch overflow-hidden rounded-sm bg-white shadow-card transition-colors duration-500 hover:bg-navy-800 lg:flex-row">
            <span className="relative block h-48 w-full shrink-0 overflow-hidden bg-foam lg:h-auto lg:w-48">
              {row.image.src ? <Image src={row.image.src} alt="" fill sizes="(min-width: 1024px) 192px, 82vw" className="object-cover" /> : null}
              <span className="absolute bottom-3 start-3 grid size-11 place-items-center rounded-full bg-white text-navy-800 shadow-card"><Icon name={row.icon} className="size-5" /></span>
            </span>
            <span className="flex flex-1 flex-col justify-center gap-2 p-5 sm:p-7">
              <span className="text-sm font-semibold tabular-nums text-teal-700 transition-colors duration-500 group-hover:text-teal-300">{String(index + 1).padStart(2, "0")}</span>
              <span className="font-display text-3xl leading-none text-navy-800 transition-colors duration-500 group-hover:text-white sm:text-4xl">{row.title}</span>
              <span className="text-lg leading-snug text-slate transition-colors duration-500 group-hover:text-white/80">{row.text}</span>
            </span>
            <span className="hidden items-center pe-6 sm:flex">
              <span className="grid size-12 place-items-center rounded-full border border-navy-800/25 text-navy-800 transition-all duration-500 group-hover:-translate-x-1 group-hover:border-white group-hover:bg-white"><ArrowLeft className="size-5" aria-hidden="true" /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
