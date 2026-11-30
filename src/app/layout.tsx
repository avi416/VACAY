import type { Metadata, Viewport } from "next";
import { Alef, Suez_One } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Headings: Suez One, a heavy Hebrew serif. Text: Alef.
const body = Alef({ variable: "--font-body-face", subsets: ["hebrew", "latin"], weight: ["400", "700"], display: "swap" });
const display = Suez_One({ variable: "--font-display-face", subsets: ["hebrew", "latin"], weight: "400", display: "swap" });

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
