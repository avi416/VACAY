import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { HeroFrame } from "@/components/layout/HeroFrame";
import { ProcessSteps } from "@/components/sections/shared";
import { ArrowLeft } from "lucide-react";
import { Photo } from "@/components/ui/Photo";
import { getContent } from "@/lib/content/get";
import { navLinks, routes, telHref, whatsappHref } from "@/lib/links";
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

  // A photo card in the corner of the frame: how to reach us directly.
  const corner = (
    <div className="relative isolate flex aspect-[16/9] flex-col items-center justify-end overflow-hidden rounded-[1.1rem] border border-[#05979b] p-4 text-center text-white sm:aspect-[16/7] lg:aspect-[3/4]">
      <span className="absolute inset-0 -z-10">
        {page.side.image.src ? <Photo image={page.side.image} sizes="(min-width: 1024px) 18rem, 100vw" /> : null}
        {/* White mist at the top, deep navy at the foot under the words. */}
        <span className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.92)_0%,rgb(255_255_255/0.85)_14%,transparent_30%)]" />
        <span className="absolute inset-0 bg-[linear-gradient(to_top,rgb(1_50_80/0.68)_0%,rgb(1_50_80/0.42)_26%,transparent_50%)]" />
      </span>
      {page.side.title ? <h2 className="text-xl font-bold leading-tight sm:text-2xl">{page.side.title}</h2> : null}
      {tel ? <a href={tel} dir="ltr" className="mt-1 text-sm font-bold underline decoration-white/60 underline-offset-4">{contact.phone}</a> : null}
      {whatsapp ? (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="group mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-navy-800 transition-colors hover:bg-mint">
          {page.side.whatsappText}<ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );

  return (
    <>
      {/* The questionnaire on the photograph. On phones the photograph stays at the top and the form follows it. */}
      <HeroFrame fit images={[page.hero.image]} logo={brand.logo} brandName={brand.name} links={navLinks(content)} searchLabel={content.ui.search.button} corner={corner} cornerWidth="min(24%, 18rem)">
        <div className="px-2.5 text-white [text-shadow:0_2px_24px_rgb(4_45_66/0.45)] sm:px-0 lg:[text-shadow:none]">
          <h1 className="hero-rise text-[clamp(2.6rem,4.6vw,4.3rem)] font-extrabold leading-[1.02]">{page.hero.title}</h1>
          {page.hero.subtitle ? <p className="hero-rise mt-2 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl">{page.hero.subtitle}</p> : null}
        </div>

        {/* Every question at once. Phones: on a white card under the photograph. Desktop: straight on the darkened photograph. The form's title and intro are read out, not shown. */}
        <div className="mt-8 rounded-[1.25rem] bg-white p-5 text-navy-800 shadow-[0_12px_32px_rgb(1_50_80/0.16)] sm:p-8 lg:mt-3 lg:rounded-none lg:bg-transparent lg:p-0 lg:text-white lg:shadow-none">
          <h2 className="sr-only">{page.form.title}</h2>
          {page.form.intro ? <p className="sr-only">{page.form.intro}</p> : null}
          <ContactForm layout="sheet" tripTypes={page.form.tripTypes} button={page.form.button} note={page.form.note} whatsappNumber={whatsapp ? contact.whatsapp : ""} t={content.ui.form} />
        </div>
      </HeroFrame>

      <ProcessSteps eyebrow={page.after.eyebrow} title={home.process.title} steps={home.process.steps} stepLabel={home.process.stepLabel} image={page.after.image} />
    </>
  );
}
