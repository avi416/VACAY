"use client";

import { ButtonContent, buttonClass } from "@/components/ui/Button";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return <html lang="he" dir="rtl"><body style={{ fontFamily: "Arial, sans-serif" }}>
    <main className="flex min-h-dvh flex-col items-center justify-center gap-m px-(--page-gutter) text-center">
      <h1 className="text-h1 font-extrabold">נתקלנו בתקלה</h1>
      <p role="alert" className="max-w-[50ch] text-lead">האתר לא נטען כרגע. אפשר לנסות שוב או לחזור לדף הבית.</p>
      <button type="button" onClick={retry} className={buttonClass("primary")}><ButtonContent arrow={false}>ניסיון נוסף</ButtonContent></button>
      {/* A full document navigation can recover even when the root layout failed. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className={buttonClass("outline")}>חזרה לדף הבית</a>
    </main>
  </body></html>;
}
