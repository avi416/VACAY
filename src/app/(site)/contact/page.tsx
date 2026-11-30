import type { Metadata } from "next";
import { Check, Clock, Mail, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageHero, SectionHeading } from "@/components/sections/shared";
import { BrandIcon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { routes, telHref, whatsappHref } from "@/lib/links";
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
  const channel = "flex items-center gap-4 rounded-md bg-white p-5 text-xl font-bold text-navy-800 ring-1 ring-navy-800/15 transition-colors hover:bg-foam";

  return (
    <>
      <PageHero hero={page.hero} />
      <section className="bg-ice py-20">
        <div className="shell grid gap-12 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <SectionHeading eyebrow="שאלון התאמה" title={page.form.title} intro={page.form.intro} />
            <Reveal delay={100} className="mt-8">
              <ContactForm tripTypes={page.form.tripTypes} button={page.form.button} note={page.form.note} whatsappNumber={whatsapp ? contact.whatsapp : ""} brand={brand.name} />
            </Reveal>
          </div>
          <aside className="lg:pt-24">
            <Reveal className="metal rounded-md p-8">
              <h2 className="text-3xl font-medium text-white">{page.side.title}</h2>
              <ul className="mt-6 grid gap-4">
                {page.side.items.map((item, index) => (
                  <li key={index} className="flex items-start gap-3 text-lg text-white/90"><span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-teal-400 text-navy-950"><Check className="size-3.5" strokeWidth={3} aria-hidden="true" /></span>{item}</li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={120} className="mt-8">
              <h2 className="text-2xl font-medium text-navy-800">{page.side.directTitle}</h2>
              <ul className="mt-4 grid gap-3">
                {whatsapp ? <li><a href={whatsapp} target="_blank" rel="noopener noreferrer" className={channel}><span className="grid size-12 place-items-center rounded-full bg-[#128c4b] text-white"><BrandIcon name="whatsapp" className="size-6" /></span>וואטסאפ</a></li> : null}
                {tel ? <li><a href={tel} className={channel}><span className="grid size-12 place-items-center rounded-full bg-navy-800 text-white"><Phone className="size-6" aria-hidden="true" /></span><span dir="ltr">{contact.phone}</span></a></li> : null}
                {contact.email ? <li><a href={`mailto:${contact.email}`} className={channel}><span className="grid size-12 place-items-center rounded-full bg-navy-800 text-white"><Mail className="size-6" aria-hidden="true" /></span><span dir="ltr" className="break-all text-lg">{contact.email}</span></a></li> : null}
                {contact.hours ? <li className="flex items-center gap-4 px-5 py-2 text-lg text-slate"><Clock className="size-6 text-teal-600" aria-hidden="true" />{contact.hours}</li> : null}
              </ul>
            </Reveal>
          </aside>
        </div>
      </section>
    </>
  );
}
