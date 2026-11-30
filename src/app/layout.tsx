import type { Metadata, Viewport } from "next";
import { Amatic_SC, Assistant } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Headings: Amatic SC, a light hand-drawn face. Text: Assistant.
const body = Assistant({ variable: "--font-body-face", subsets: ["hebrew", "latin"], display: "swap" });
const display = Amatic_SC({ variable: "--font-display-face", subsets: ["hebrew", "latin"], weight: ["400", "700"], display: "swap" });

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
