export type ConsentChoice = "accepted" | "rejected";
export const CONSENT_KEY = "vacay-consent-v1";
export const CONSENT_EVENT = "vacay:consent";
export const CONSENT_OPEN_EVENT = "vacay:consent-open";
let memory: ConsentChoice | null | undefined;

type Pixel = { (...args: unknown[]): void; queue?: unknown[][]; callMethod?: unknown };

export function readConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  if (memory !== undefined) return memory;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return memory = value === "accepted" || value === "rejected" ? value : null;
  } catch { return memory = null; }
}

function applyToPixel(granted: boolean) {
  const pixel = (window as unknown as { fbq?: Pixel }).fbq;
  if (!pixel) return;
  try {
    // Do not replay queued events if permission was withdrawn while the script was loading.
    if (!granted && !pixel.callMethod && pixel.queue) pixel.queue = pixel.queue.filter((entry) => entry[0] !== "track");
    pixel("consent", granted ? "grant" : "revoke");
  } catch { /* A blocked advertising script must not affect the site. */ }
}

function clearAdCookies() {
  const host = window.location.hostname.split(".");
  const domains = ["", ...host.map((_, index) => host.slice(index).join("."))];
  for (const entry of document.cookie.split(";")) {
    const name = entry.trim().split("=")[0];
    if (!/^_fb[pc]$/.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; Path=/;${domain ? ` Domain=${domain};` : ""} SameSite=Lax`;
  }
}

export function saveConsent(choice: ConsentChoice) {
  memory = choice;
  applyToPixel(choice === "accepted");
  if (choice === "rejected") clearAdCookies();
  try { window.localStorage.setItem(CONSENT_KEY, choice); } catch { /* Keep this visit's choice in memory. */ }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function subscribeConsent(listener: () => void) {
  const sync = () => {
    applyToPixel(readConsent() === "accepted");
    if (readConsent() !== "accepted") clearAdCookies();
    listener();
  };
  const storage = (event: StorageEvent) => { if (event.key === CONSENT_KEY || event.key === null) { memory = undefined; sync(); } };
  window.addEventListener(CONSENT_EVENT, sync);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(CONSENT_EVENT, sync); window.removeEventListener("storage", storage); };
}
