import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { SplitHeading } from "@/components/sections/Blocks";
import { ContactHero } from "@/components/sections/ContactHero";
import { whatsappRequestHref } from "@/components/sections/TripCard";
import { buttonClass } from "@/components/ui/Button";
import chips from "@/components/ui/chip-list.module.css";
import { dialogCopy } from "@/content/shared";
import { getPublished } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { cn, container } from "@/lib/styles";
import styles from "./contact.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPublished("settings");
  return pageMetadata("/contact", seo.contact);
}

/** Owner 2026-11-30: the contact page is the home hero's framed composition, with the form in the cut;
    below it, quick WhatsApp pills by service (the /cruises city pills' look: chip-list flow + teal outline).
    Owner 2026-12-01: the pills end a section-y-compact above the footer line (as the home's last block). */
export default async function ContactPage() {
  // E6 U-E2: the copy, photos and topics are the managed `contactPage` (hidden topics dropped, sorted by `order`).
  const [content, settings] = await Promise.all([getPublished("contactPage"), getPublished("settings")]);
  const { quick } = content;
  return (
    <>
      <ContactHero hero={content.hero} form={<ContactForm copy={content.form} />} />
      <section aria-labelledby="quick-title" className={cn("scroll-mt-24 pt-(--section-y) pb-(--section-y-compact)", container, styles.pills)}>
        <div className="mb-xl flex flex-col items-center gap-s text-center">
          <SplitHeading id="quick-title">{quick.title}</SplitHeading>
          {quick.intro ? <p className="text-small text-subtle">{quick.intro}</p> : null}
        </div>
        <ul className={cn(chips.list, chips.flow)}>
          {quick.topics.map(({ id, label: topic }) => (
            <li key={id}>
              <a
                href={whatsappRequestHref("נושא", topic, settings)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${topic}: פנייה בוואטסאפ (${dialogCopy.newTab})`}
                className={buttonClass("outline", chips.chip, "filter")}
              >
                {topic}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
