"use client";
// The admin shell (2026-12-02, the layout of a WordPress admin; before: E4-13a / P-D7 one sticky header). Rendered
// outside <Suspense>, so the top bar (logo, "ניהול האתר", the search slot, "צפייה באתר", "יציאה") and the side menu are in
// the prerendered shell. No <h1> here: each view has its own. One URL: the view is the hash (`/admin#cruises`), so the
// browser's back button moves between the views. The save state is reported by AdminScreen through AdminFrame, so
// leaving with unsaved changes asks first.
import { createContext, type ReactNode, type RefObject, useCallback, useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ChevronsRight, ExternalLink, LogOut, Menu, Search, User, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { site } from "@/content/site";
import { cn } from "@/lib/styles";
import { adminActions } from "./actions";
import { MENU, type View, viewOf } from "./areas";
import styles from "./admin.module.css";
import { useConfirm } from "./useConfirm";

export type SaveState = "dirty" | "draft" | "saved";
type Status = { state: SaveState; dirty: boolean } | null;
const StatusContext = createContext<{ status: Status; report: (status: Status) => void }>({ status: null, report: () => {} });
export const useReportStatus = () => useContext(StatusContext).report;

/** `open(view, true)` keeps the scroll position (a search jump scrolls to its field itself). */
export type ViewState = { view: View; open: (view: View, keepScroll?: boolean) => void };
/** `searchSlot`: the element in the top bar where AdminScreen mounts the compact search (it owns the content). */
type Shell = ViewState & { searchSlot: HTMLElement | null };
const ShellContext = createContext<Shell | null>(null);
export const useShell = () => useContext(ShellContext);

// The shared button component (tests/button-cascade: every prerendered button carries it, no local radius).
export const headerLink = buttonClass("ghost", cn("min-h-11 gap-xs text-mist", styles.headerAction), "compact");
const iconButton = (className?: string) => buttonClass("ghost", cn(styles.iconAction, className), "iconOnly");

const noSubscribe = () => () => {};

/** The current view, kept in the URL hash. `initial` is the view of a URL without a hash (the tests open an area directly). */
export function useViewState(initial: View = "dashboard"): ViewState {
  const [view, setView] = useState<View>(initial);
  // The hash is read after hydration only (the server never sees it), once, as a render-time update.
  const isHydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [isHashRead, setHashRead] = useState(false);
  if (isHydrated && !isHashRead) {
    setHashRead(true);
    const fromHash = viewOf(window.location.hash);
    if (fromHash) setView(fromHash);
  }
  useEffect(() => {
    const sync = () => setView(viewOf(window.location.hash) ?? "dashboard");
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  const open = useCallback((next: View, keepScroll = false) => {
    setView(next);
    try {
      if (viewOf(window.location.hash) !== next) window.history.pushState(null, "", `#${next}`);
    } catch { /* a document without a real URL: the view still changes */ }
    if (!keepScroll && typeof window.scrollTo === "function") window.scrollTo({ top: 0 });
  }, []);
  return { view, open };
}

/** The save state only (no layout): what the logout form needs to ask before leaving. */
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

/** The menu links: real `<a href="#view">` links, so they work before hydration and open in a new tab. */
function MenuList({ view, onPick }: { view: View; onPick: (view: View) => void }) {
  return (
    <nav aria-label="ניווט ניהול">
      <ul className={styles.navList}>
        {MENU.map(({ id, label, icon: Icon }) => (
          <li key={id}>
            <a
              href={`#${id}`} aria-current={view === id ? "page" : undefined} aria-label={label} title={label} className={styles.navItem}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onPick(id);
              }}
            >
              <Icon aria-hidden="true" className={styles.navIcon} />
              <span className={styles.navLabel}>{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

type DrawerProps = { id: string; open: boolean; onClose: () => void; view: View; onPick: (view: View) => void };

/** The menu on phones: a modal <dialog>, so focus stays inside it and Esc closes it; a click on the dark area closes it too. */
function Drawer({ id, open, onClose, view, onPick }: DrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element || typeof element.showModal !== "function") return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return (
    <dialog ref={dialog} id={id} aria-label="תפריט ניהול" className={styles.drawer} onClose={onClose}>
      <div className={styles.drawerPanel}>
        <div className={styles.drawerHead}>
          <p className={styles.drawerTitle}>תפריט</p>
          <button type="button" className={buttonClass("ghost", styles.drawerClose, "iconOnly")} aria-label="סגירת התפריט" onClick={onClose}>
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>
        <MenuList view={view} onPick={onPick} />
      </div>
      {/* For the pointer only: the keyboard and screen readers close with Esc or with the button above. */}
      <button type="button" tabIndex={-1} aria-hidden="true" className={buttonClass("bare", styles.drawerBackdrop)} onClick={onClose} />
    </dialog>
  );
}

type TopbarProps = {
  logout: () => Promise<void>; menuButton: RefObject<HTMLButtonElement | null>; drawerId: string; isDrawerOpen: boolean; onMenu: () => void;
  setSearchSlot: (element: HTMLElement | null) => void;
};

function Topbar({ logout, menuButton, drawerId, isDrawerOpen, onMenu, setSearchSlot }: TopbarProps) {
  const searchId = useId();
  const [isSearchOpen, setSearchOpen] = useState(false);
  return (
    <header className={styles.topbar}>
      <button
        ref={menuButton} type="button" className={iconButton("md:hidden")} aria-label="תפריט" aria-haspopup="dialog" aria-expanded={isDrawerOpen}
        aria-controls={drawerId} onClick={onMenu}
      >
        <Menu aria-hidden="true" className="size-6" />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo; the admin is not a public page */}
      <img src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY" className={styles.topLogo} />
      <p className={styles.topTitle}>ניהול האתר</p>
      <div ref={setSearchSlot} id={searchId} className={styles.topSearch} data-open={isSearchOpen} />
      <div className={styles.topActions}>
        <button
          type="button" className={iconButton("md:hidden")} aria-label="חיפוש משפט מהאתר" aria-expanded={isSearchOpen} aria-controls={searchId}
          onClick={() => setSearchOpen(!isSearchOpen)}
        >
          <Search aria-hidden="true" className="size-5" />
        </button>
        <a href={site.url} target="_blank" rel="noopener noreferrer" className={headerLink}>
          <ExternalLink aria-hidden="true" className="size-5" /><span className={styles.headerLabel}>צפייה באתר</span><span className="sr-only"> (נפתח בלשונית חדשה)</span>
        </a>
        <span className={styles.topUser}><User aria-hidden="true" className="size-5" />מנהל האתר</span>
        <LogoutForm logout={logout} />
      </div>
    </header>
  );
}

type ShellProps = { children: ReactNode; logout?: () => Promise<void>; initialView?: View };

/** The whole frame: the top bar, the side menu (a drawer on phones) and <main> with the page's content. */
export function AdminShell({ children, logout = adminActions.logout, initialView }: ShellProps) {
  const sideId = useId();
  const drawerId = useId();
  const state = useViewState(initialView);
  const [searchSlot, setSearchSlot] = useState<HTMLElement | null>(null);
  const [isCollapsed, setCollapsed] = useState(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // The drawer belongs to phones only: when the window grows past 48rem the side menu takes over.
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const wide = window.matchMedia("(min-width: 48rem)");
    const close = () => { if (wide.matches) setDrawerOpen(false); };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  const closeDrawer = () => {
    setDrawerOpen(false);
    menuButton.current?.focus(); // back to the button that opened it
  };

  return (
    <AdminFrame>
      <ShellContext value={{ ...state, searchSlot }}>
        <div className={styles.shell}>
          <Topbar
            logout={logout} menuButton={menuButton} drawerId={drawerId} isDrawerOpen={isDrawerOpen} onMenu={() => setDrawerOpen(true)}
            setSearchSlot={setSearchSlot}
          />
          <div id={sideId} className={styles.side} data-collapsed={isCollapsed}>
            <MenuList view={state.view} onPick={state.open} />
            <div className={styles.sideFoot}>
              <button
                type="button" className={buttonClass("bare", styles.navItem)} aria-expanded={!isCollapsed} aria-controls={sideId}
                aria-label={isCollapsed ? "הרחבת תפריט" : "כיווץ תפריט"} title={isCollapsed ? "הרחבת תפריט" : "כיווץ תפריט"}
                onClick={() => setCollapsed(!isCollapsed)}
              >
                <ChevronsRight aria-hidden="true" className={cn(styles.navIcon, styles.collapseIcon)} />
                <span className={styles.navLabel}>כיווץ תפריט</span>
              </button>
            </div>
          </div>
          <main id="content" tabIndex={-1} className={styles.content}>{children}</main>
        </div>
        <Drawer id={drawerId} open={isDrawerOpen} onClose={closeDrawer} view={state.view} onPick={(view) => { state.open(view); closeDrawer(); }} />
      </ShellContext>
    </AdminFrame>
  );
}
