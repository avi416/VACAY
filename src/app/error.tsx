"use client";

import { ButtonContent, ButtonLink, buttonClass } from "@/components/ui/Button";

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return <section aria-labelledby="page-error-title" className="mx-auto flex min-h-[65dvh] max-w-[65ch] flex-col items-center justify-center gap-m px-(--page-gutter) pt-(--page-top) pb-2xl text-center">
    <h1 id="page-error-title" className="text-h1 font-extrabold">העמוד לא נטען כרגע</h1>
    <p role="alert" className="text-lead text-muted">אירעה תקלה בטעינת העמוד. אפשר לנסות שוב או לחזור לדף הבית.</p>
    <div className="flex flex-wrap justify-center gap-s">
      <button type="button" onClick={retry} className={buttonClass("primary")}><ButtonContent arrow={false}>ניסיון נוסף</ButtonContent></button>
      <ButtonLink href="/" variant="outline" arrow={false}>חזרה לדף הבית</ButtonLink>
    </div>
  </section>;
}
