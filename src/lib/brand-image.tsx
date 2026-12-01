import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* ImageResponse (Satori) cannot read CSS variables; these mirror src/app/globals.css (palette v5). */
const WHITE = "#ffffff"; // --color-white
const PAGE_TINT = "#e5f5f4"; // --color-navy-950 (light-aqua page tint)

/** The site logo (logo-vacay-v2.png), natural 465×112. */
const LOGO = { width: 465, height: 112 };

const dataUrl = (file: string) => `data:image/png;base64,${readFileSync(join(process.cwd(), file)).toString("base64")}`;

/* Read once at module scope: the handlers then touch no uncached I/O, so /icon, /apple-icon and /opengraph-image prerender as static routes. */
const MARK_SRC = dataUrl("public/images/logo/favicon-mark.png"); // owner's heart + plane, 512×512, ~8% transparent padding
const LOGO_SRC = dataUrl("public/images/logo/logo-vacay-v2.png");

/** Square icon: the owner's mark centred. Small icons stay transparent; larger ones (apple-icon) sit on white because iOS has no transparency. */
export async function brandIcon(size: number): Promise<ImageResponse> {
  const isFavicon = size <= 64;
  const mark = Math.round(size * (isFavicon ? 0.9 : 0.7));
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: isFavicon ? "transparent" : WHITE }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>, not next/image. */}
        <img src={MARK_SRC} alt="" width={mark} height={mark} />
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
