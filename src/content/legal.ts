import documents from "./legal.json";

// VACAY legal documents, verbatim from the approved draft (.claude/org/content/legal-draft-E1.md).
// `[חסר: …]` and `[ימולא …]` placeholders stay visible until the client and her lawyer fill them (L5).

/** Inline text may hold `code`, **bold** and [label](/path) links; see `src/app/legal/page.tsx`. */
export type LegalBlock =
  | { kind: "heading" | "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "table"; items: string[]; rows: string[][] };
export type LegalSection = {
  id: "terms-of-use" | "privacy-policy" | "accessibility-statement";
  label: string;
  title: string;
  paragraphs: string[];
  blocks: LegalBlock[];
};

export const legalSections = documents as LegalSection[];
/** The fourth /legal section: every licence and credit on the site (owner); its photo list keeps the #photo-credits anchor. */
export const LICENSES = { id: "licenses", label: "רישיונות וקרדיטים" } as const;
export const PHOTO_CREDITS = { id: "photo-credits", label: "תמונות" } as const;
// Internal (U8-2, not shown): DRAFT — נדרשת סקירה של עורך הדין של הלקוחה לפני פרסום (שער אנושי, קריטריון L5, פריטי צ'קליסט 59/60/45). אין במסמך טענה לעמידה בדין או לציות מאומת.
export const legalDraftNotice = "המסמכים בעמוד זה הם טיוטה וממתינים לאישור משפטי.";
