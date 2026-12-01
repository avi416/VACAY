import type { ReactNode } from "react";
import { cn } from "@/lib/styles";

/* Line icons: 24px grid, 1.75 stroke, round caps, currentColor, sized in em (design-spec Icons). */
const paths = {
  whatsapp: <><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" /><path d="M9.5 9.5c.5 2 2 3.5 4 4l1-1 1.5.8-.5 1.5c-3 0-6-3-6-6l1.5-.5.8 1.5z" /></>,
  mail: <><path d="M3 6H15A6 6 0 0 1 15 18H3Z" /><path d="M3 7.5L10.5 12.5L18 7.5" /></>,
  accessibility: <><path d="M10 3H12A2.25 2.25 0 0 1 12 7.5H10Z" /><path d="M4 10H20" /><path d="M12 10V15L8.5 21" /><path d="M12 15L15.5 21" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <><path d="M6 6L18 18" /><path d="M18 6L6 18" /></>,
  chevron: <path d="M6 9l6 6 6-6" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  // Content icons (ContentIcon in src/content/shared.ts). ship, gem, globe: the client demo paths, verbatim (ICON-1).
  plane: <><path d="M3 12.5 21 4l-4.5 16-4.5-6.5z" /><path d="M12 13.5 21 4" /></>,
  bed: <><path d="M3 18V7" /><path d="M3 14h18v4" /><path d="M21 14v-2a3 3 0 0 0-3-3h-7v5" /><circle cx="7" cy="11" r="1.75" /></>,
  car: <><path d="M5 16H4a1 1 0 0 1-1-1v-3l2-5h14l2 5v3a1 1 0 0 1-1 1h-1" /><path d="M3 12h18" /><path d="M9.25 16.5h5.5" /><circle cx="7.5" cy="16.5" r="1.75" /><circle cx="16.5" cy="16.5" r="1.75" /></>,
  bus: <><rect x="5" y="3.5" width="14" height="14" rx="2.5" /><path d="M5 11h14" /><path d="M8 17.5V20M16 17.5V20" /><path d="M8.5 14.25h.01M15.5 14.25h.01" /></>,
  ticket: <><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" /><path d="M14 9v1.5M14 13.5V15" /></>,
  snow: <><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /><path d="M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5" /></>,
  globe: <path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20z" />,
  ship: <path d="M2 14l10-4 10 4-4 5H6z M5 12V7h14v5M9 7V4h6v3M2 21q2 2 5 0 2 2 5 0 2 2 5 0 2 2 5 0" />,
  gem: <path d="M2 8l4-5h12l4 5-10 14z M2 8h20m-10 14L8 8l4-5 4 5z" />,
  award: <><circle cx="12" cy="9" r="5.5" /><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5" /></>,
  phone: <path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;

type IconProps = {
  name: IconName;
  className?: string;
  /** A label makes the icon meaningful; without one it is decorative. */
  label?: string;
};

export function Icon({ name, className, label }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-(--icon-size) shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

/** An icon in its round plate (dark teal on aqua, or ink on turquoise). */
export function IconPlate({ name, tone = "dark", className }: { name: IconName; tone?: "dark" | "gold"; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-[2.75em] shrink-0 place-items-center rounded-full",
        tone === "dark" ? "bg-navy-800 text-gold-light" : "bg-gold text-ink",
        className,
      )}
    >
      <Icon name={name} />
    </span>
  );
}
