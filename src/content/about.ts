// About content, verbatim from the client demo (#about); `aboutIntro` is the home #about section (/about redirects there). No people, quotes or numbers (brief A7).
import { contactHref, images, quizLabel, type CtaContent, type ImageRef, type PageHeroContent } from "./shared";

export const aboutHero: PageHeroContent = {
  title: "מי אנחנו",
  intro: "חופשות, קרוזים וחוויות בעולם",
  image: { src: "/images/hero/hero-about.webp", alt: "", width: 330, height: 240 },
};

export const aboutIntro: { title: string; paragraphs: string[]; image: ImageRef } = {
  title: "נעים להכיר, VACAY",
  paragraphs: [
    "אנחנו סוכנות תיירות בוטיק לחופשות בארץ ובעולם. כל תכנון מתחיל בשיחה על מי שנוסע, מה אוהבים לעשות ואיך רוצים שהחופשה תרגיש.",
    "בחופשה עירונית נחבר בין הטיסה, המלון וההופעה שחיכיתם לה. בקרוז נבחר יחד את חברת השייט, האונייה, החדר ונמלי העגינה. אפשר גם לשלב כמה ימים בים בטיול שכבר תכננתם.",
  ],
  image: { ...images.map, alt: "מפת העולם" },
};

export const aboutPanorama: ImageRef = { src: "/images/cards/about-panorama.webp", alt: "איי יוון, רומא, פריז ואיים טרופיים", width: 1024, height: 94 };

export const aboutServicesTitle = "מה אפשר לתכנן איתנו?";

export const aboutCta: CtaContent = {
  title: "בואו נתכנן יחד את החופשה הבאה שלכם",
  action: { label: quizLabel, href: contactHref("חופשה בחו״ל") },
};
