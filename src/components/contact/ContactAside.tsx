import { ButtonArrow, buttonClass, ButtonContent } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SocialLinks } from "@/components/ui/SocialLinks";
import { dialogCopy } from "@/content/shared";
import { phoneLinks } from "@/content/site";
import { getPublished } from "@/lib/content";
import { buildWhatsappUrl } from "@/lib/whatsapp";

/** Static contact details (TC-E1-424). Owner 2026-11-30: part of the contact hero; below 52em on the page colour after
    the form, from 52em white on the hero's scrim under the heading (colours in contact-hero.module.css). The contact
    photo is the hero's photo now, so it is not repeated here. */
type Props = {
  /** The home world card's title and pill classes, when the details sit in that card (ContactHero). */
  titleClassName?: string;
  actionClassName?: string;
};

export async function ContactAside({ titleClassName, actionClassName }: Props = {}) {
  // E6 U-E2: the copy is the managed `contactPage.aside` (hidden items already dropped, sorted by `order`).
  const [{ aside }, settings] = await Promise.all([getPublished("contactPage"), getPublished("settings")]);
  const { title, items } = aside;
  // E4-13b: the phone and WhatsApp number are the published settings (schema-checked; defaults on failure).
  const phone = phoneLinks(settings.whatsapp, settings.phoneDisplay);
  const cta = { label: aside.action, href: buildWhatsappUrl(aside.message, settings.whatsapp) };
  return (
    <aside aria-labelledby="contact-aside-title" className="flex flex-col gap-s">
      <h2 id="contact-aside-title" className={titleClassName ?? "text-h3 font-extrabold text-mist"}>{title}</h2>
      <ul className="flex list-disc flex-col gap-3xs ps-m text-body text-mist">
        {items.map((item) => <li key={item.id}>{item.text}</li>)}
      </ul>
      <a href={phone.href} dir="ltr" className="inline-flex min-h-11 items-center gap-3xs self-start text-body font-bold text-teal underline">
        <Icon name="phone" />{phone.display}
      </a>
      {actionClassName ? (
        <a href={cta.href} target="_blank" rel="noopener noreferrer" className={actionClassName}>
          {cta.label}<ButtonArrow /><span className="sr-only"> ({dialogCopy.newTab})</span>
        </a>
      ) : (
        <a href={cta.href} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "self-start")}>
          <ButtonContent>{cta.label}<span className="sr-only"> ({dialogCopy.newTab})</span></ButtonContent>
        </a>
      )}
      <SocialLinks social={settings.social} />
    </aside>
  );
}
