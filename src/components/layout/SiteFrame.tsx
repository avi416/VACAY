"use client";

import type { ReactNode } from "react";
import { useSitePathname } from "@/lib/pathname";

/** Legal uses a standalone light document layout (palette v5 F5); every other page sits on the page gradient (tokens.json gradients.page). */
export function SiteFrame({ header, footer, children }: { header: ReactNode; footer: ReactNode; children: ReactNode }) {
  const path = useSitePathname().replace(/\/$/, "");
  const legal = path === "/legal";
  const admin = path === "/admin" || path.startsWith("/admin/"); // the admin has its own header, and its own <main> next to its menu
  const chrome = !legal && !admin;
  return <div data-site-frame={legal ? "legal" : "standard"} className={legal
    ? "relative isolate flex min-h-dvh flex-col bg-ground text-mist"
    : "relative isolate flex min-h-dvh flex-col overflow-x-clip bg-ground bg-(image:--gradient-page)"}>
    {chrome && header}
    {admin ? children : <main id="content" tabIndex={-1} className="flex-1">{children}</main>}
    {chrome && footer}
  </div>;
}
