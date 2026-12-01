"use client";
// The admin header (E4-13a): rendered outside <Suspense> so the logo, the title, "הצגת האתר" and "יציאה" are in the
// prerendered shell. The save state comes from AdminScreen through AdminFrame once the content has loaded.
import { createContext, type ReactNode, useContext, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { site } from "@/content/site";
import { cn } from "@/lib/styles";
import { adminActions } from "./actions";
import { useConfirm } from "./useConfirm";

export type SaveState = "dirty" | "draft" | "saved";
type Status = { state: SaveState; dirty: boolean } | null;
const StatusContext = createContext<{ status: Status; report: (status: Status) => void }>({ status: null, report: () => {} });
export const useReportStatus = () => useContext(StatusContext).report;

const STATE_TEXT: Record<SaveState, string> = {
  dirty: "יש שינויים שלא נשמרו",
  draft: "נשמר, עוד לא מופיע באתר",
  saved: "הכול מופיע באתר",
};

export function AdminFrame({ children }: { children: ReactNode }) {
  const [status, report] = useState<Status>(null);
  return <StatusContext value={{ status, report }}>{children}</StatusContext>;
}

function StatusLine() {
  const { status } = useContext(StatusContext);
  if (!status) return null;
  const { state } = status;
  return (
    <p className={cn("rounded-full px-s py-3xs text-small font-bold", state === "saved" ? "bg-gold-pale text-mist" : state === "draft" ? "bg-sky text-mist" : "border border-danger bg-white text-danger")}>
      <span className="sr-only">מצב: </span>{STATE_TEXT[state]}
    </p>
  );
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
        void confirm({ title: "לצאת בלי לשמור?", text: "השינויים שלא נשמרו יימחקו.", confirm: "יציאה", danger: true }).then((ok) => {
          if (!ok) return;
          confirmed.current = true;
          form.requestSubmit();
        });
      }}
    >
      <button type="submit" className={buttonClass("outline", undefined, "compact")}>יציאה</button>
      {dialog}
    </form>
  );
}

export function AdminHeader({ logout = adminActions.logout }: { logout?: () => Promise<void> }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-s rounded-card bg-(--cube-surface) px-m py-s shadow-(--cube-shadow)">
      <div className="flex flex-wrap items-center gap-s">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo; the admin is not a public page */}
        <img src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY" className="h-9 w-auto" />
        <h1 className="text-h3 font-extrabold text-mist">ניהול התוכן באתר</h1>
        <StatusLine />
      </div>
      <div className="flex flex-wrap gap-xs">
        <a href={site.url} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", undefined, "compact")}>
          הצגת האתר<span className="sr-only"> (נפתח בלשונית חדשה)</span>
        </a>
        <LogoutForm logout={logout} />
      </div>
    </header>
  );
}
