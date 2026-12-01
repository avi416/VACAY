"use client";
// The admin header (E4-13a; P-D7 the parallel admin's look): a sticky white bar rendered outside <Suspense>, so the logo,
// "ניהול האתר", "צפייה באתר" and "יציאה" are in the prerendered shell. It holds no <h1>: each view has its own.
// The save state is reported by AdminScreen through AdminFrame, so leaving with unsaved changes asks first.
import { createContext, type ReactNode, useContext, useRef, useState } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { site } from "@/content/site";
import { cn } from "@/lib/styles";
import { adminActions } from "./actions";
import styles from "./admin.module.css";
import { useConfirm } from "./useConfirm";

export type SaveState = "dirty" | "draft" | "saved";
type Status = { state: SaveState; dirty: boolean } | null;
const StatusContext = createContext<{ status: Status; report: (status: Status) => void }>({ status: null, report: () => {} });
export const useReportStatus = () => useContext(StatusContext).report;

// The shared button component (tests/button-cascade: every prerendered button carries it, no local radius).
export const headerLink = buttonClass("ghost", cn("min-h-11 gap-xs text-mist", styles.headerAction), "compact");

export function AdminFrame({ children }: { children: ReactNode }) {
  const [status, report] = useState<Status>(null);
  return <StatusContext value={{ status, report }}>{children}</StatusContext>;
}

/** A real form, so logging out works before hydration; with unsaved changes it asks first. */
function LogoutForm({ logout }: { logout: () => Promise<void> }) {
  const { status } = useContext(StatusContext);
  const [dialog, confirm] = useConfirm();
  const confirmed = useRef(false);
  return (
    <form
      action={logout}
      onSubmit={(event) => {
        if (!status?.dirty || confirmed.current) return;
        event.preventDefault();
        const form = event.currentTarget;
        void confirm({ title: "לצאת בלי לשמור?", text: "יש שינויים שעוד לא נשמרו. הם יימחקו.", confirm: "יציאה", danger: true }).then((ok) => {
          if (!ok) return;
          confirmed.current = true;
          form.requestSubmit();
        });
      }}
    >
      <button type="submit" className={headerLink}><LogOut aria-hidden="true" className="size-5" /><span className={styles.headerLabel}>יציאה</span></button>
      {dialog}
    </form>
  );
}

export function AdminHeader({ logout = adminActions.logout }: { logout?: () => Promise<void> }) {
  return (
    <header className={cn("sticky top-0 z-30 border-b border-edge/40 bg-white", styles.header)}>
      <div className={cn("mx-auto flex w-full max-w-[64rem] items-center gap-x-s px-(--page-gutter) py-xs", styles.headerRow)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo; the admin is not a public page */}
        <img src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY" className={cn("h-9 w-auto", styles.headerLogo)} />
        <p className={cn("min-w-0 flex-1 font-extrabold text-mist", styles.headerTitle)}>ניהול האתר</p>
        <a href={site.url} target="_blank" rel="noopener noreferrer" className={headerLink}>
          <ExternalLink aria-hidden="true" className="size-5" /><span className={styles.headerLabel}>צפייה באתר</span><span className="sr-only"> (נפתח בלשונית חדשה)</span>
        </a>
        <LogoutForm logout={logout} />
      </div>
    </header>
  );
}
