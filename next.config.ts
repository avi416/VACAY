import type { NextConfig } from "next";
import { siteCsp } from "./src/lib/admin/csp";
import { assertFirebaseOnlyConfig, assertNoDevOnlyFlagsInProduction } from "./src/lib/admin/env";
import { ADMIN_HOST_PATTERN } from "./src/lib/hosts";

// FC-03: no admin mock and no emulator in a production build or server (architecture-E4 §6, §8.5).
assertNoDevOnlyFlagsInProduction();
// E9-B: CONTENT_FIREBASE_ONLY=1 without CONTENT_PROVIDER=firebase and a complete Firebase config fails the build.
assertFirebaseOnlyConfig();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  images: {
    // The photographs come from Firebase Storage (US). Through the optimizer they reach the browser from Vercel's CDN,
    // near the visitor, as AVIF or WebP at the width shown, instead of the full original from Firebase on every visit.
    formats: ["image/avif", "image/webp"],
    // One quality for every image: the default 75 is served at 85, which keeps the photographs sharp after resizing.
    qualities: [85],
    // Fewer widths than the default, and none above 2048 (the sources are smaller than that anyway):
    // fewer versions to make, and fewer reads of the original from Firebase Storage.
    deviceSizes: [640, 828, 1080, 1280, 1600, 2048],
    imageSizes: [128, 256, 384, 512],
    // An optimized image is kept for 31 days. Uploaded images are named by their content hash, so a new picture
    // always has a new address and a long cache never shows an old one.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      // Images uploaded from the admin and by the migration (content-images/).
      { protocol: "https", hostname: "firebasestorage.googleapis.com", pathname: "/v0/b/**" },
    ],
  },
  // A11Y-4: the conventional address of the accessibility statement leads to it (308).
  // Owner 2026-11-30: the site is four pages; the former /about and /destinations lead to their sections (308).
  async redirects() {
    return [
      { source: "/accessibility", destination: "/legal#accessibility-statement", permanent: true },
      { source: "/privacy", destination: "/legal#privacy-policy", permanent: true }, // comparison N3 (as in the parallel project)
      { source: "/about", destination: "/#about", permanent: true },
      { source: "/destinations", destination: "/vacations#inspiration", permanent: true },
    ];
  },
  async headers() {
    const production = process.env.NODE_ENV === "production";
    return [{ source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: siteCsp(production) }, // HDR-A1; HDR-A2 amendment: the admin host too
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Cross-Origin-Resource-Policy", value: "same-origin" }, // HDR-A5
      ...(production ? [{ key: "Strict-Transport-Security", value: "max-age=63072000" }] : []),
      ...(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
    ] }, {
      // HDR-A3: the admin host is never indexed, cached or leaked as a referrer, whatever the indexing flag says.
      // Later rules win for the same key. src/proxy.ts sets the same values on the responses it produces itself.
      source: "/:path*",
      has: [{ type: "host", value: ADMIN_HOST_PATTERN }],
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }, {
      // P-D9: the Google sign-in popup. `same-origin-allow-popups` keeps the popup this page opens in its group (so
      // `popup.focus()` and window.close() keep working where Google's COOP allows) and still isolates the page from
      // openers. The result itself travels on a BroadcastChannel, which reaches every same-origin page even when the
      // opener link is severed (Google's own COOP does that), so sign-in never depends on this; `popup.closed` is not used.
      // Matches /admin/login, the start route and the callback page. Later rules win for the same key.
      source: "/admin/login/:path*",
      headers: [{ key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }],
    }];
  },
  // A hero video is uploaded from the admin in pieces of 3MB (lib/video/inspect.ts VIDEO_CHUNK_BYTES); the default
  // limit of a Server Action body is 1MB. The room above 3MB is for the multipart overhead.
  experimental: { serverActions: { bodySizeLimit: "3500kb" } },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Resolve this project independently of lockfiles in parent directories.
    root: __dirname,
    rules: {
      // Keep CSS Modules on Next's native pipeline (including :global selectors).
      "*.css": {
        condition: { not: { path: "*.module.css" } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
