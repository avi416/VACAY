import { usePathname } from "next/navigation";

/**
 * Vercel's ISR regeneration renders the root route as "/index", while the
 * browser hydrates it as "/". Any server-rendered branch keyed on the path
 * must see the same value on both sides, or React throws hydration error #418.
 */
export function normalizePathname(pathname: string): string {
  return pathname === "/index" || pathname === "/index/" ? "/" : pathname;
}

/** True when a plain link (no hash, no query) points at the page being viewed. */
export function isCurrentPage(href: string, pathname: string): boolean {
  if (href.includes("#") || href.includes("?")) return false;
  const clean = (path: string) => normalizePathname(path).replace(/(.)\/$/, "$1");
  return clean(href) === clean(pathname);
}

/** `usePathname()` with the root route normalized for SSR/client parity. */
export function useSitePathname(): string {
  return normalizePathname(usePathname());
}
