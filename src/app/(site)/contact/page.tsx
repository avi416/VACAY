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
  const row = "group -mx-3 flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-white/10";
  const icon = "grid size-12 shrink-0 place-items-center rounded-full";
  const card = "shadow-[0_30px_80px_-35px_rgb(2_20_33/0.55)] rounded-2xl lg:rounded-[1.75rem]";

  return (
    <>
      <PageHero hero={page.hero} top />

      {/* The form rides up over the bottom of the photograph, so it is the first thing in view. */}
      <section className="relative z-10 -mt-[11rem] pb-16 sm:-mt-[12rem] sm:pb-24 lg:-mt-[18rem] lg:pb-28">
        <div className="shell grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div className={`${card} bg-white p-6 sm:p-10 lg:p-12`}>
            {page.form.eyebrow ? <p className="eyebrow">{page.form.eyebrow}</p> : null}
            <h2 className="mt-3 text-3xl leading-tight text-navy-800 sm:text-4xl">{page.form.title}</h2>
            {page.form.intro ? <p className="mt-3 max-w-xl text-lg leading-relaxed text-slate">{page.form.intro}</p> : null}
            <div className="mt-8 border-t border-navy-800/10 pt-7">
              <ContactForm tripTypes={page.form.tripTypes} button={page.form.button} note={page.form.note} whatsappNumber={whatsapp ? contact.whatsapp : ""} brand={brand.name} t={content.ui.form} />
            </div>
          </div>

          {/* Desktop: a little lower than the form, over the corner of the photograph. */}
          <div className="grid gap-5 lg:mt-[11rem]">
            <div className={`${card} metal p-6 sm:p-8`}>
              {page.side.directTitle ? <p className="eyebrow on-dark">{page.side.directTitle}</p> : null}
              <h2 className="mt-3 text-3xl leading-tight sm:text-4xl">{page.side.title}</h2>
              <ul className="mt-6 grid gap-1">
                {whatsapp ? (
                  <li>
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={row}>
                      <span className={`${icon} bg-[#128c4b]`}><BrandIcon name="whatsapp" className="size-6" /></span>
                      <span className="flex-1"><span className="block text-sm font-semibold text-white/70">{page.side.whatsappLabel}</span><span className="block font-display text-2xl leading-tight">{page.side.whatsappText}</span></span>
                      <ArrowLeft className="size-5 text-white/60 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
                    </a>
                  </li>
                ) : null}
                {tel ? (
                  <li>
                    <a href={tel} className={row}>
                      <span className={`${icon} bg-white/10 text-teal-300`}><Phone className="size-5" aria-hidden="true" /></span>
                      <span className="flex-1"><span className="block text-sm font-semibold text-white/70">{page.side.phoneLabel}</span><span dir="ltr" className="block text-right font-display text-2xl leading-tight">{contact.phone}</span></span>
                      <ArrowLeft className="size-5 text-white/60 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
                    </a>
                  </li>
                ) : null}
                {contact.email ? (
                  <li>
                    <a href={`mailto:${contact.email}`} className={row}>
                      <span className={`${icon} bg-white/10 text-teal-300`}><Mail className="size-5" aria-hidden="true" /></span>
                      <span dir="ltr" className="min-w-0 flex-1 break-all text-right text-lg font-semibold">{contact.email}</span>
                    </a>
                  </li>
                ) : null}
              </ul>
              {contact.hours ? <p className="mt-5 flex items-center gap-3 border-t border-white/15 pt-5 text-white/80"><Clock className="size-5 shrink-0 text-teal-300" aria-hidden="true" />{contact.hours}</p> : null}
            </div>

            {page.side.items.length ? (
              <Reveal className="overflow-hidden rounded-2xl bg-ice lg:rounded-[1.75rem]">
                {page.side.image.src ? <div className="relative m-2 aspect-[16/7] overflow-hidden rounded-xl bg-foam"><Photo image={page.side.image} sizes="(min-width: 1024px) 30vw, 100vw" /></div> : null}
                <ul className="grid gap-3 p-6 pt-4 sm:grid-cols-2 lg:grid-cols-1">
                  {page.side.items.map((item, index) => (
                    <li key={index} className="flex items-start gap-3 text-lg leading-snug text-ink"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-teal-500 text-white"><Check className="size-3.5" strokeWidth={3} aria-hidden="true" /></span>{item}</li>
                  ))}
                </ul>
              </Reveal>
            ) : null}
          </div>
        </div>
      </section>

      <ProcessSteps eyebrow={page.after.eyebrow} title={home.process.title} steps={home.process.steps} stepLabel={home.process.stepLabel} image={page.after.image} />
    </>
  );
}
