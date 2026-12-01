import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { navigation } from "@/content/site";
import { container, cubeGap, gradientText, cn } from "@/lib/styles";

// Its own <title> (a11y review F2): never the home page's title.
export const metadata: Metadata = { title: "העמוד לא נמצא" };

/** Owner 2026-11-30: a clean hero on the white page (no cube), the owner's illustration beside the text on desktop, above it on mobile. */
export default function NotFound() {
  return (
    <section aria-labelledby="nf-title" className={cn(container, cubeGap, "flex min-h-[80svh] flex-col-reverse items-center justify-center gap-xl pt-(--page-top) xl:flex-row")}>
      <div className="flex w-full min-w-0 flex-col items-center gap-m text-center xl:items-start xl:text-start">
        <p aria-hidden="true" className={cn("text-hero leading-none font-black", gradientText)}>
          404
        </p>
        <h1 id="nf-title" className="text-h2 font-extrabold">
          העמוד הזה לא נמצא.
        </h1>
        <p className="max-w-[46ch] text-lead text-muted">ייתכן שהקישור השתנה או שהעמוד הוסר. אפשר <Link href="/" className="text-teal underline">לחזור לדף הבית</Link> או ליצור קשר.</p>
        <div className="flex flex-wrap justify-center gap-xs xl:justify-start">
          <ButtonLink href="/">לדף הבית</ButtonLink>
          <ButtonLink href="/contact" variant="outline">
            יצירת קשר
          </ButtonLink>
        </div>
        <nav aria-label="עמודים באתר">
          <ul className="flex flex-wrap justify-center gap-x-m gap-y-xs text-small text-muted xl:justify-start">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="underline hover:text-teal">{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {/* Decorative: the text says everything. Last in the DOM: column-reverse puts it on top on mobile, the row puts it at the end (left in RTL). */}
      <Image src="/images/not-found-illustration.webp" alt="" width={1672} height={941} priority sizes="(min-width: 80rem) 50vw, 100vw" className="h-auto w-full min-w-0" style={{ maxInlineSize: 1672 }} />
    </section>
  );
}
