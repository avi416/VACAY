import type { Metadata } from "next";
import Image from "next/image";
import { ContactForm } from "@/components/contact/ContactForm";
import { ArrowIcon, HeroFrame } from "@/components/layout/HeroFrame";
import { Section } from "@/components/sections/shared";
import { getContent } from "@/lib/content/get";
import { navLinks, routes, telHref, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.contact.seo, routes.contact);
}

export default async function ContactPage() {
  const content = await getContent();
  const { contact: page, settings } = content;
  const { contact, brand } = settings;
  const whatsapp = whatsappHref(contact);
  const tel = telHref(contact);

  // A photo card in the corner of the frame: how to reach us directly. The list of what we plan is read out, not shown.
  const corner = (
    <div className="hx-world hx-detail">
      <div className="hx-panel">
        <aside aria-labelledby="contact-aside-title" className="hx-aside">
          {page.side.title ? <h2 id="contact-aside-title" className="hx-title">{page.side.title}</h2> : null}
          {page.side.items.length ? <ul className="sr-only">{page.side.items.map((item, index) => <li key={index}>{item}</li>)}</ul> : null}
          {tel ? <a href={tel} dir="ltr" className="hx-tel">{contact.phone}</a> : null}
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="hx-action">
              {page.side.whatsappText}<ArrowIcon /><span className="sr-only"> (נפתח בלשונית חדשה)</span>
            </a>
          ) : null}
        </aside>
      </div>
      {page.side.image.src ? <Image src={page.side.image.src} alt="" fill sizes="(min-width: 832px) 18vw, 100vw" className="hx-world-photo" /> : null}
    </div>
  );

  return (
    <>
      {/* The questionnaire inside the opening photograph. On phones the photograph comes first and the form follows on white. */}
      <HeroFrame images={[page.hero.image]} logo={brand.logo} brandName={brand.name} links={navLinks(content)} title={page.hero.title} subtitle={page.hero.subtitle} corner={corner}
        form={<ContactForm layout="sheet" title={page.form.title} intro={page.form.intro} tripTypes={page.form.tripTypes} button={page.form.button} note={page.form.note} whatsappNumber={whatsapp ? contact.whatsapp : ""} t={content.ui.form} />} />

      {/* Quick topics: each opens WhatsApp with the topic already in the message. */}
      {whatsapp && page.quick.topics.length ? (
        <Section title={page.quick.title} intro={page.quick.intro}>
          <ul className="sx-chips">
            {page.quick.topics.map((topic, index) => (
              <li key={index}>
                <a href={whatsappHref(contact, `${contact.whatsappMessage}\n${page.quick.topicLabel}: ${topic}`)} target="_blank" rel="noopener noreferrer" aria-label={`${topic}: פנייה בוואטסאפ (נפתח בלשונית חדשה)`} className="sx-chip">{topic}</a>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
