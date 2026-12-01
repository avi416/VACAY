import { JsonLd } from "@/components/seo/JsonLd";
import { cn, gradientText } from "@/lib/styles";
import styles from "./faq.module.css";

/** Home FAQ (E4-04: the items are the managed `home.faq`; E6 U-D: the title is `homePage.faqTitle`; both from the page): native <details>/<summary>, no JS; no surface; centred below xl, start-aligned beside why-VACAY from xl (row wrapper in page.tsx). Emits FAQPage JSON-LD with the same items. */
export function Faq({ title, items }: { title: string; items: readonly { question: string; answer: string }[] }) {
  return (
    <section aria-labelledby="faq-title" className="flex flex-col items-center xl:items-start">
      <h2 id="faq-title" className={cn("max-w-full text-center text-h2 leading-[1.1] font-extrabold text-balance xl:text-start", gradientText)}>{title}</h2>
      <div className={styles.list}>
        {items.map(({ question: q, answer: a }) => (
          <details key={q} className={styles.item}>
            <summary className={styles.summary}>
              <span>{q}</span>
              {/* lucide "Plus" geometry, inline: lucide-react is not installed (no new dependency without approval). */}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" className={styles.icon} aria-hidden="true" focusable="false">
                <path d="M5 12h14M12 5v14" />
              </svg>
            </summary>
            <p className={styles.answer}>{a}</p>
          </details>
        ))}
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map(({ question: q, answer: a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        }}
      />
    </section>
  );
}
