import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContactForm } from "@/components/contact/ContactForm";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { getContent } from "@/lib/content/get";
import { findLanding, landingSlugs } from "@/lib/landings";
import { routes, whatsappHref } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/go/[slug]">;

export async function generateStaticParams() {
  return landingSlugs(await getContent()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, content] = await Promise.all([params, getContent()]);
  const landing = findLanding(content, slug);
  if (!landing) return {};
  const base = pageMetadata(content, { title: landing.headline || landing.title, description: landing.subtitle }, `${routes.landing}/${encodeURIComponent(slug)}`);
  // Campaign pages are for people who clicked an ad; they stay out of search results.
  return { ...base, robots: { index: false, follow: false } };
}

async function Landing({ params }: Pick<Props, "params">) {
  const [{ slug }, content] = await Promise.all([params, getContent()]);
  const landing = findLanding(content, slug);
  if (!landing) notFound();
  const { contact, brand } = content.settings;
  const whatsapp = whatsappHref(contact);

  return (
    <section className="relative isolate bg-navy-950 text-white">
      <div className="absolute inset-x-0 top-0 -z-10 h-[62svh] overflow-hidden lg:h-full">
        <Photo image={landing.image} sizes="100vw" priority className="slide-drift" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/55 to-navy-950/35 lg:bg-gradient-to-l lg:from-navy-950/95 lg:via-navy-950/70 lg:to-navy-950/30" />
      </div>
      <div className="shell grid gap-10 pb-16 pt-28 lg:min-h-dvh lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16 lg:py-28">
        <div className="lg:col-start-1 lg:row-start-1">
          {landing.eyebrow ? <p className="eyebrow on-dark hero-rise">{landing.eyebrow}</p> : null}
          <h1 className="hero-rise mt-4 text-[clamp(2.4rem,6vw,4.75rem)] leading-[1.05]">{landing.headline}</h1>
          {landing.subtitle ? <p className="hero-rise mt-5 max-w-xl text-xl leading-relaxed text-white/85">{landing.subtitle}</p> : null}
        </div>

        <div className="rounded-2xl bg-white p-6 text-ink lg:rounded-[1.75rem] shadow-[0_30px_70px_-30px_rgb(0_0_0/0.7)] sm:p-9 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {landing.formTitle ? <p className="mb-6 font-display text-2xl text-navy-800">{landing.formTitle}</p> : null}
          <ContactForm tripTypes={content.contact.form.tripTypes} button={content.contact.form.button} note={content.contact.form.note}
            whatsappNumber={whatsapp ? contact.whatsapp : ""} brand={brand.name} t={content.ui.form}
            presetTripType={landing.tripType || undefined} presetDestination={landing.destination || undefined} source={`landing:${slug}`} />
        </div>

        {landing.reasons.length ? (
          <ul className="grid gap-5 lg:col-start-1 lg:row-start-2">
            {landing.reasons.map((reason, index) => (
              <li key={index} className="flex items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-teal-500/20 text-teal-300 ring-1 ring-teal-300/40"><Icon name={reason.icon} className="size-6" /></span>
                <span>
                  <span className="block font-display text-2xl">{reason.title}</span>
                  {reason.text ? <span className="mt-1 block text-lg leading-relaxed text-white/75">{reason.text}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export default function LandingPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-navy-950" />}>
      <Landing params={params} />
    </Suspense>
  );
}
