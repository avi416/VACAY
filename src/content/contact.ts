// `/contact` copy, verbatim from the client demo (#contact). Limits live in `lib/contact-validation.ts` (U7).
import { buildWhatsappUrl } from "@/lib/whatsapp";
import { contactFields } from "./contact-fields";
import type { PageHeroContent } from "./shared";

export const contactHero: PageHeroContent = {
  title: "צור קשר",
  intro: "בואו נתחיל לתכנן את החופשה הבאה שלכם",
  image: { src: "/images/hero/hero-contact.webp", alt: "", width: 252, height: 262 },
};

export const inquiry = {
  title: "התאמת חופשה או קרוז",
  intro: "ספרו לנו מי נוסע ומה תרצו לחוות. שדות המסומנים בכוכבית הם שדות חובה.",
  fields: contactFields,
  submit: "פתיחת הפנייה בוואטסאפ",
} as const;

/** Form status and notices (handoff-dev §2.3, brief K4). `notice`: CNT-1, `status`/`fallback`: CNT-2 (w2-content final texts); `notesHint`: legal-draft-E1 (U7b-1). */
export const contactFormCopy = {
  /** The submit button label while locked. */
  opening: "פותחים את וואטסאפ…",
  /** Shown as long as a WhatsApp URL exists, also after the lock ends. */
  status: "ההודעה מוכנה, והיא תישלח רק אחרי שתלחצו בוואטסאפ על ״שלח״.",
  fallback: { lead: "וואטסאפ לא נפתח?", link: "פתיחת ההודעה בוואטסאפ" },
  /** Two paragraphs above the submit button; the privacy link follows the second. */
  notice: [
    "הפרטים שתמלאו ייכנסו להודעת וואטסאפ מוכנה אל VACAY, וישמשו רק כדי לחזור אליכם עם הצעה. האתר עצמו לא שומר אותם.",
    "השליחה מתבצעת בוואטסאפ (WhatsApp, Meta), בכפוף לתנאי WhatsApp, ורק אחרי שתלחצו שם על ״שלח״. שדות בלי כוכבית הם רשות. נא לא לכלול מידע רפואי או פרטי כרטיס אשראי.",
  ],
  privacy: { label: "מדיניות הפרטיות", href: "/legal#privacy-policy" },
  notesHint: "אל תכתבו כאן מידע רפואי או רגיש. נשמח לשמוע עליו בשיחה.",
} as const;

/** Quick contact by service: each pill opens WhatsApp with the default greeting + "נושא: <topic>" (as the dialog CTAs). */
export const quickContact = {
  title: "פנייה מהירה לפי נושא",
  // DRAFT copy, pending owner approval
  intro: "בחרו נושא, וההודעה בוואטסאפ תיפתח עם הנושא כבר בפנים",
  topics: ["טיסות", "מלונות", "השכרת רכב", "העברות", "חופשה בארץ", "חופשה בחו״ל", "קרוז", "קרוז מאורגן", "קרוז כשר", "הופעות וכדורגל"],
} as const;

const asideMessage = "שלום, אשמח לתכנן חופשה עם VACAY";

/** `cta.message`: the aside builds its link with the published number (E4-13b); `cta.href` is the default-number link. */
export const contactAside: { title: string; items: string[]; cta: { label: string; message: string; href: string } } = {
  title: "נשמח לשמוע מכם",
  items: ["חופשות בארץ ובעולם", "הפלגות במגוון חברות שייט", "טיסות ומלונות", "השכרת רכב והעברות", "כרטיסים להופעות ולמשחקים"],
  cta: { label: "דברו איתנו ישירות בוואטסאפ", message: asideMessage, href: buildWhatsappUrl(asideMessage) },
};
