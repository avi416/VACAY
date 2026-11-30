import type { Metadata, Viewport } from "next";
import { Bellefair, IBM_Plex_Sans_Hebrew } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Headings: Bellefair, a fine high-contrast serif. Text: IBM Plex Sans Hebrew.
const body = IBM_Plex_Sans_Hebrew({ variable: "--font-body-face", subsets: ["hebrew", "latin"], weight: ["300", "400", "500", "600", "700"], display: "swap" });
const display = Bellefair({ variable: "--font-display-face", subsets: ["hebrew", "latin"], weight: "400", display: "swap" });

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: "VACAY",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#023251", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
