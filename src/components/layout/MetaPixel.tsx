"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { readConsent, subscribeConsent } from "@/lib/consent";
import { prepareMetaPixel, resetMetaPageView, trackMetaPageView } from "@/lib/meta-pixel";

/** Loads Meta Pixel only after the visitor accepted cookies. */
export function MetaPixel({ pixelId }: { pixelId: string }) {
  const pathname = usePathname();
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => null);
  const [prepared, setPrepared] = useState(false);

  useEffect(() => {
    if (consent !== "accepted") { resetMetaPageView(); return; }
    if (!prepareMetaPixel(pixelId)) return;
    trackMetaPageView(pathname);
    // The queue must exist before the external script can execute.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrepared(true);
  }, [consent, pathname, pixelId]);

  if (!pixelId || consent !== "accepted" || !prepared) return null;
  return <Script id="meta-pixel" src="https://connect.facebook.net/en_US/fbevents.js" strategy="afterInteractive" />;
}
