import { readConsent } from "./consent";

type PixelCommand = unknown[];
type PixelFunction = { (...args: PixelCommand): void; callMethod?: (...args: PixelCommand) => void; queue: PixelCommand[]; push: PixelFunction; loaded: boolean; version: string };
type PixelWindow = Window & { fbq?: PixelFunction; _fbq?: PixelFunction };
let initializedId = "";
let lastPathname: string | null = null;

const permitted = () => typeof window !== "undefined" && readConsent() === "accepted";

/** Queue commands before the script loads. Nothing is requested from Meta here. */
export function prepareMetaPixel(pixelId: string): boolean {
  if (!permitted() || !/^\d{1,32}$/.test(pixelId)) return false;
  try {
    const browser = window as PixelWindow;
    if (!browser.fbq) {
      const pixel = function (...args: PixelCommand) {
        if (pixel.callMethod) pixel.callMethod(...args);
        else pixel.queue.push(args);
      } as PixelFunction;
      pixel.queue = []; pixel.push = pixel; pixel.loaded = true; pixel.version = "2.0";
      browser.fbq = pixel;
      browser._fbq ??= pixel;
    }
    if (initializedId !== pixelId) {
      // No automatic form discovery and no advanced matching: visitor details never reach Meta.
      browser.fbq("set", "autoConfig", false, pixelId);
      browser.fbq("consent", "grant");
      browser.fbq("init", pixelId);
      initializedId = pixelId;
    }
    return true;
  } catch { return false; }
}

export function trackMetaPageView(pathname: string) {
  if (!permitted() || !initializedId || pathname === lastPathname) return;
  try { (window as PixelWindow).fbq?.("track", "PageView"); lastPathname = pathname; } catch { /* Tracking must never break navigation. */ }
}

/** No arguments, so form data can never become event parameters. */
export function trackMetaLead() {
  if (!permitted() || !initializedId) return;
  try { (window as PixelWindow).fbq?.("track", "Lead"); } catch { /* Tracking is optional. */ }
}

export function resetMetaPageView() { lastPathname = null; }
