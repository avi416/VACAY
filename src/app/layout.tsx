import type { Metadata, Viewport } from "next";
import { Assistant, Google_Sans } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Headings: Google Sans, light and airy (chosen by the client). Text: Assistant.
const body = Assistant({ variable: "--font-body-face", subsets: ["hebrew", "latin"], display: "swap" });
const display = Google_Sans({ variable: "--font-display-face", subsets: ["hebrew", "latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: "VACAY",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#023251", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: the page scrolls smoothly, but Next.js jumps straight to the top of a new page instead of gliding there.
    <html lang="he" dir="rtl" data-scroll-behavior="smooth" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
