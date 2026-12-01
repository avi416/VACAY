import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { LICENSES, legalSections, PHOTO_CREDITS, type LegalBlock } from "@/content/legal";
import { ExternalLink } from "@/components/sections/TripCard";
import { photoCredits } from "@/lib/photo-credits";
import styles from "./legal.module.css";

// updated 2026-12-01 (owner): the documents are final, so /legal follows the site-wide indexing rule and is in the sitemap.
export const metadata: Metadata = pageMetadata("/legal", { title: "מידע משפטי" });

// updated 2026-12-01: + [address](mailto:address) for the business contact email (a strict address, LTR).
const MAILTO = /^\[([^\]]+)\]\(mailto:([\w.+-]+@[\w-]+(?:\.[\w-]+)+)\)$/;
const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(\/(?![\/\\])[^)\s\\]*\)|\[[^\]]+\]\(mailto:[\w.+-]+@[\w-]+(?:\.[\w-]+)+\))/;

/** Renders the draft's inline markup: `code` as an LTR island, **bold**, and [label](/path) site links (never `//host` or `/\host`, which browsers treat as external). */
function inline(text: string): ReactNode[] {
  return text.split(INLINE).filter(Boolean).map((part, index) => {
    if (part.startsWith("`")) return <code key={index} dir="ltr">{part.slice(1, -1)}</code>;
    if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const mail = part.match(MAILTO);
    if (mail) return <a key={index} href={`mailto:${mail[2]}`} dir="ltr">{mail[1]}</a>;
    const link = part.match(/^\[([^\]]+)\]\((\/(?![\/\\])[^)\s\\]*)\)$/);
    return link ? <Link key={index} href={link[2]}>{link[1]}</Link> : part;
  });
}

function Block({ block }: { block: LegalBlock }) {
  if (block.kind === "heading") return <h3>{inline(block.text)}</h3>;
  if (block.kind === "list") return <ul>{block.items.map((item, i) => <li key={i}>{inline(item)}</li>)}</ul>;
  if (block.kind === "table") return <table>
    <thead><tr>{block.items.map((cell, i) => <th key={i} scope="col">{cell}</th>)}</tr></thead>
    <tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, i) => i === 0
      ? <th key={i} scope="row">{inline(cell)}</th> : <td key={i}>{inline(cell)}</td>)}</tr>)}</tbody>
  </table>;
  // A paragraph block may hold several lines; each line is its own paragraph.
  return <>{block.text.split("\n").filter(Boolean).map((line, i) => <p key={i}>{inline(line)}</p>)}</>;
}

export default function LegalPage() {
  return <div className={styles.page}>
    {/* Owner layout (2026-12-01): a grey tab bar with the three documents; the licences section is reached by scrolling. */}
    <nav aria-label="ניווט בדף המשפטי" className={styles.nav}>
      <ul>{legalSections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.label}</a></li>)}</ul>
    </nav>
    <article className={styles.article}>
      <h1>תנאי שימוש, מדיניות פרטיות והצהרת נגישות</h1>
      {legalSections.map((section) => <section id={section.id} key={section.id} aria-labelledby={`${section.id}-title`}>
        <h2 id={`${section.id}-title`}>{section.title}</h2>
        {section.paragraphs.map((text, index) => <p key={index}>{inline(text)}</p>)}
        {section.blocks.map((block, index) => <Block key={index} block={block} />)}
      </section>)}
      <section id={LICENSES.id} aria-labelledby={`${LICENSES.id}-title`}>
        <h2 id={`${LICENSES.id}-title`}>{LICENSES.label}</h2>
        <section id={PHOTO_CREDITS.id} aria-labelledby={`${PHOTO_CREDITS.id}-title`}>
          <h3 id={`${PHOTO_CREDITS.id}-title`}>{PHOTO_CREDITS.label}</h3>
          <p>הצילומים באתר מתפרסמים לפי הרישיונות הבאים.</p>
          <ul>{photoCredits().map((credit) => <li key={credit.sourceUrl ?? credit.src}>
            {credit.lang ? <bdi lang="en" dir="ltr">{credit.label}</bdi> : credit.label}
            {": "}<bdi lang="en" dir="ltr">{credit.author}</bdi>
            {credit.license ? <>{" · "}{credit.licenseUrl
              ? <ExternalLink href={credit.licenseUrl}><bdi lang="en" dir="ltr">{credit.license}</bdi></ExternalLink>
              : <bdi lang="en" dir="ltr">{credit.license}</bdi>}</> : null}
            {credit.sourceUrl ? <>{" · "}<ExternalLink href={credit.sourceUrl}>מקור</ExternalLink></> : null}
          </li>)}</ul>
          {/* 2026-12-01: the home slides are the owner's own; Unsplash stays on the two home world cards and the /contact hero. */}
          <p>התמונות בשני כרטיסי העולמות בעמוד הבית ותמונת הפתיחה בעמוד צור קשר הן מ-<bdi dir="ltr" lang="en">Unsplash</bdi>, לפי
            {" "}<ExternalLink href="https://unsplash.com/license"><bdi dir="ltr" lang="en">Unsplash License</bdi></ExternalLink>.</p>
        </section>
        <h3>גופן</h3>
        <p>הגופן באתר הוא <bdi dir="ltr" lang="en">Google Sans</bdi>, לפי
          {" "}<ExternalLink href="https://openfontlicense.org"><bdi dir="ltr" lang="en">SIL Open Font License 1.1</bdi></ExternalLink>.
          {" "}<bdi dir="ltr" lang="en">Copyright 2025 The Google Sans Project Authors</bdi>.</p>
        <h3>אייקונים</h3>
        <p>האייקונים ברצועת השירותים, וצורות האייקונים בטופס יצירת הקשר ובשאלות הנפוצות, הם מ-<bdi dir="ltr" lang="en">Lucide</bdi>, לפי
          {" "}<ExternalLink href="https://lucide.dev/license"><bdi dir="ltr" lang="en">ISC License</bdi></ExternalLink>.
          {" "}<bdi dir="ltr" lang="en">Copyright (c) Lucide Contributors</bdi>.</p>
        <p>אייקוני הרשתות החברתיות הם של <bdi dir="ltr" lang="en">Font Awesome Free</bdi>, לפי
          {" "}<ExternalLink href="https://creativecommons.org/licenses/by/4.0/"><bdi dir="ltr" lang="en">CC BY 4.0</bdi></ExternalLink>
          {" "}(<ExternalLink href="https://fontawesome.com/license/free"><bdi dir="ltr" lang="en">Font Awesome Free License</bdi></ExternalLink>).
          {" "}<bdi dir="ltr" lang="en">Copyright (c) Fonticons, Inc.</bdi></p>
        <p>אייקון הנגישות בכפתור הצף הוא של <bdi dir="ltr" lang="en">Bootstrap Icons</bdi>, לפי
          {" "}<ExternalLink href="https://github.com/twbs/icons/blob/main/LICENSE"><bdi dir="ltr" lang="en">MIT License</bdi></ExternalLink>.
          {" "}<bdi dir="ltr" lang="en">Copyright (c) The Bootstrap Authors</bdi>.</p>
        <p>שניהם מגיעים דרך הספרייה <bdi dir="ltr" lang="en">react-icons</bdi>, לפי
          {" "}<ExternalLink href="https://github.com/react-icons/react-icons/blob/master/LICENSE"><bdi dir="ltr" lang="en">MIT License</bdi></ExternalLink>.</p>
      </section>
    </article>
    <div className={styles.bottom}>
      <Link href="/" className={styles.returnLink}>חזרה לדף הבית</Link>
    </div>
  </div>;
}
