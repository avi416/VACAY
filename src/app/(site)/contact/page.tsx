import type { Metadata } from "next";
import { ArrowLeft, Check, Clock, Mail, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageHero, ProcessSteps } from "@/components/sections/shared";
import { BrandIcon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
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
  const { contact: page, settings, home } = content;
  const { contact, brand } = settings;
  const whatsapp = whatsappHref(contact);
  const tel = telHref(contact);
  const tile = "group relative flex min-h-36 flex-col justify-between overflow-hidden rounded-2xl p-6 text-white transition-transform duration-500 hover:-translate-y-1";

  return (
    <>
      <PageHero hero={page.hero} compact />

      <section className="bg-ice py-16 sm:py-24 lg:py-32">
        <div className="shell grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-x-20 lg:gap-y-0">
          {/* Phones: heading, form, then the direct channels. Desktop: heading and channels beside the form. */}
          <div className="lg:col-start-1 lg:row-start-1">
            <Reveal>
              {page.form.eyebrow ? <p className="eyebrow">{page.form.eyebrow}</p> : null}
              <h2 className="mt-4 text-[clamp(2.4rem,5vw,4.5rem)] leading-[1.04] text-navy-800">{page.form.title}</h2>
              {page.form.intro ? <p className="mt-6 max-w-lg text-xl leading-relaxed text-slate">{page.form.intro}</p> : null}
            </Reveal>
          </div>

          <div className="rounded-2xl bg-white p-6 sm:p-10 lg:col-start-2 lg:rounded-[1.75rem] lg:row-span-2 lg:row-start-1 lg:self-start lg:p-12">
            <ContactForm tripTypes={page.form.tripTypes} button={page.form.button} note={page.form.note} whatsappNumber={whatsapp ? contact.whatsapp : ""} brand={brand.name} t={content.ui.form} />
          </div>

          <div className="lg:col-start-1 lg:row-start-2 lg:pt-10">
            <Reveal delay={120}>
              <h2 className="eyebrow font-sans">{page.side.directTitle}</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {whatsapp ? (
                  <li>
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${tile} bg-[#128c4b]`}>
                      <span className="flex items-center justify-between"><BrandIcon name="whatsapp" className="size-9" /><ArrowLeft className="size-5 transition-transform duration-300 group-hover:-translate-x-1.5" aria-hidden="true" /></span>
                      <span><span className="block text-sm font-semibold text-white/80">{page.side.whatsappLabel}</span><span className="block font-display text-3xl leading-tight">{page.side.whatsappText}</span></span>
                    </a>
                  </li>
                ) : null}
                {tel ? (
                  <li>
                    <a href={tel} className={`${tile} bg-navy-800`}>
                      <span className="flex items-center justify-between"><Phone className="size-8 text-teal-300" aria-hidden="true" /><ArrowLeft className="size-5 transition-transform duration-300 group-hover:-translate-x-1.5" aria-hidden="true" /></span>
                      <span><span className="block text-sm font-semibold text-white/80">{page.side.phoneLabel}</span><span dir="ltr" className="block text-right font-display text-3xl leading-tight">{contact.phone}</span></span>
                    </a>
                  </li>
                ) : null}
                {contact.email ? (
                  <li className="sm:col-span-2">
                    <a href={`mailto:${contact.email}`} className="group flex items-center gap-4 rounded-2xl bg-white p-5 text-navy-800">
                      <Mail className="size-7 shrink-0 text-teal-600" aria-hidden="true" /><span dir="ltr" className="break-all font-display text-2xl">{contact.email}</span>
                    </a>
                  </li>
                ) : null}
              </ul>
              {contact.hours ? <p className="mt-4 flex items-center gap-3 text-lg text-slate"><Clock className="size-5 text-teal-600" aria-hidden="true" />{contact.hours}</p> : null}
            </Reveal>

            {page.side.items.length ? (
              <Reveal delay={200} className="mt-10 overflow-hidden rounded-2xl bg-white lg:rounded-[1.5rem]">
                {page.side.image.src ? <div className="relative m-2 aspect-[16/7] overflow-hidden rounded-xl bg-foam"><Photo image={page.side.image} sizes="(min-width: 1024px) 40vw, 100vw" /></div> : null}
                <div className="p-7 pt-5">
                  <h2 className="text-3xl text-navy-800">{page.side.title}</h2>
                  <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                    {page.side.items.map((item, index) => (
                      <li key={index} className="flex items-start gap-3 text-lg text-ink"><span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-teal-500 text-white"><Check className="size-3.5" strokeWidth={3} aria-hidden="true" /></span>{item}</li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ) : null}
          </div>
        </div>
      </section>

      <ProcessSteps eyebrow={page.after.eyebrow} title={home.process.title} steps={home.process.steps} stepLabel={home.process.stepLabel} image={page.after.image} />
    </>
  );
}
