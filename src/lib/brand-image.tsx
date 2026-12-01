import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* ImageResponse (Satori) cannot read CSS variables; these mirror src/app/globals.css (palette v5). */
const PAGE_TINT = "#e5f5f4"; // --color-navy-950 (light-aqua page tint)

/** The site logo (logo-vacay-v2.png), natural 465×112. */
const LOGO = { width: 465, height: 112 };

const dataUrl = (file: string) => `data:image/png;base64,${readFileSync(join(process.cwd(), file)).toString("base64")}`;

/* Read once at module scope: the handlers then touch no uncached I/O, so /icon, /apple-icon and /opengraph-image prerender as static routes. */
// 2026-12-01: the parallel project's icon (full-bleed navy square, teal heart, gold plane), 512×512, white artefact cleaned.
const MARK_SRC = dataUrl("public/images/logo/favicon-mark.png");
const LOGO_SRC = dataUrl("public/images/logo/logo-vacay-v2.png");

/** Square icon: the full-bleed navy mark scaled to the whole square, no padding or background (opaque, so fine on iOS). */
export async function brandIcon(size: number): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>, not next/image. */}
        <img src={MARK_SRC} alt="" width={size} height={size} />
      </div>
    ),
    { width: size, height: size },
  );
}

/** 1200×630 sharing image: the logo at its natural width, centred on the light-aqua page tint. */
export async function brandSocialImage(): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: PAGE_TINT }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>, not next/image. */}
        <img src={LOGO_SRC} alt="" width={LOGO.width} height={LOGO.height} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
