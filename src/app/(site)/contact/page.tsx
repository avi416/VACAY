import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageHero } from "@/components/sections/shared";
import { BrandIcon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { getContent } from "@/lib/content/get";
import { routes, telHref, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  return pageMetadata(content, content.contact.seo, routes.contact);
}

const two = (index: number) => String(index + 1).padStart(2, "0");

export default async function ContactPage() {
  const content = await getContent();
  const { contact: page, settings, home } = content;
  const { contact, brand } = settings;
  const whatsapp = whatsappHref(contact);
  const tel = telHref(contact);
  const channels = [
    whatsapp ? { label: "וואטסאפ", value: "שלחו לנו הודעה", href: whatsapp, external: true, ltr: false } : null,
    tel ? { label: "טלפון", value: contact.phone, href: tel, external: false, ltr: true } : null,
    contact.email ? { label: "אימייל", value: contact.email, href: `mailto:${contact.email}`, external: false, ltr: true } : null,
  ].filter((channel) => channel !== null);
  const row = "group grid grid-cols-[5.5rem_1fr_auto] items-baseline gap-4 border-t border-navy-800/20 py-6";

  return (
    <>
      <PageHero hero={page.hero} />

      <section className="bg-ice py-24 lg:py-32">
        <div className="shell grid gap-16 lg:grid-cols-[1fr_1.2fr] lg:gap-24">
          {/* Stays in view beside the form: who you are writing to, and the direct ways to reach them. */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal>
              <p className="eyebrow">שאלון התאמה</p>
              <h2 className="mt-4 text-[clamp(2.4rem,5vw,4.5rem)] leading-[1.04] text-navy-800">{page.form.title}</h2>
              {page.form.intro ? <p className="mt-6 max-w-lg text-xl leading-relaxed text-slate">{page.form.intro}</p> : null}
            </Reveal>

            {channels.length ? (
              <Reveal delay={120} className="mt-14">
                <h2 className="eyebrow font-sans">{page.side.directTitle}</h2>
                <ul className="mt-4 border-b border-navy-800/20">
                  {channels.map((channel) => (
                    <li key={channel.label}>
                      <a href={channel.href} target={channel.external ? "_blank" : undefined} rel={channel.external ? "noopener noreferrer" : undefined} className={row}>
                        <span className="flex items-center gap-2 text-sm font-semibold text-teal-700">{channel.external ? <BrandIcon name="whatsapp" className="size-4" /> : null}{channel.label}</span>
                        <span dir={channel.ltr ? "ltr" : undefined} className="break-all text-right font-display text-3xl leading-tight text-navy-800 transition-colors group-hover:text-teal-700 sm:text-4xl">{channel.value}</span>
                        <ArrowLeft className="size-5 self-center text-navy-800 opacity-30 transition-[opacity,transform] duration-300 group-hover:-translate-x-1.5 group-hover:opacity-100" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                  {contact.hours ? <li className="grid grid-cols-[5.5rem_1fr] items-baseline gap-4 border-t border-navy-800/20 py-6"><span className="text-sm font-semibold text-teal-700">שעות</span><span className="text-xl text-ink">{contact.hours}</span></li> : null}
                </ul>
              </Reveal>
            ) : null}

            {page.side.items.length ? (
              <Reveal delay={200} className="mt-14">
                <h2 className="eyebrow font-sans">{page.side.title}</h2>
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-lg text-slate">
                  {page.side.items.map((item, index) => <li key={index} className="flex items-center gap-2"><span aria-hidden="true" className="size-1.5 rounded-full bg-teal-500" />{item}</li>)}
                </ul>
              </Reveal>
            ) : null}
          </div>

          <div>
            <ContactForm tripTypes={page.form.tripTypes} button={page.form.button} note={page.form.note} whatsappNumber={whatsapp ? contact.whatsapp : ""} brand={brand.name} />
          </div>
        </div>
      </section>

      {/* What happens next, so sending the form is not a leap into the dark. */}
      {home.process.steps.length ? (
        <section className="metal on-dark py-24 lg:py-32">
          <div className="shell">
            <Reveal>
              <p className="eyebrow on-dark">מה קורה אחרי ששולחים</p>
              <h2 className="mt-4 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[1.05] text-white">{home.process.title}</h2>
            </Reveal>
            <ol className="mt-16 grid gap-12 lg:grid-cols-3 lg:gap-0">
              {home.process.steps.map((step, index) => (
                <li key={index} className="lg:border-e lg:border-white/15 lg:px-10 lg:first:ps-0 lg:last:border-e-0">
                  <Reveal delay={index * 120}>
                    <span aria-hidden="true" className="outline-text-light block font-display text-[7.5rem] leading-none">{two(index).slice(1)}</span>
                    <h3 className="mt-6 text-4xl text-white">{step.title}</h3>
                    <p className="mt-4 text-lg leading-relaxed text-white/80">{step.text}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}
    </>
  );
}
