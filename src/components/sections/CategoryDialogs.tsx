import Image from "next/image";
import { CalendarDays, ChevronLeft, X } from "lucide-react";
import type { SiteContent } from "@/lib/content/model";
import { hasDetail, windowId, type Detail } from "@/lib/details";
import { contactHref, whatsappHref } from "@/lib/links";

type Labels = SiteContent["ui"]["detail"];

/**
 * The content windows of a page, one per category card, as in the reference design: a panel that slides up from the foot
 * of the screen, a bar with the name, back and close, the content, and a WhatsApp button that carries the topic.
 * Each window is a closed <dialog> in the page; a link to #its-name opens it (see DialogController). Styles in app/sections.css.
 */
export function CategoryDialogs({ items, content }: { items: Detail[]; content: SiteContent }) {
  const { contact } = content.settings;
  const labels = content.ui.detail;
  const seen = new Set<string>();
  return (
    <>
      {items.filter(hasDetail).map((item) => {
        const id = windowId(item.title);
        if (seen.has(id)) return null;
        seen.add(id);
        const talk = whatsappHref(contact, `${contact.whatsappMessage}\n${labels.topicLabel}: ${item.title}`) || contactHref(item.title);
        return <CategoryDialog key={id} id={id} item={item} labels={labels} talk={talk} />;
      })}
    </>
  );
}

function CategoryDialog({ id, item, labels, talk }: { id: string; item: Detail; labels: Labels; talk: string }) {
  const paragraphs = item.body.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const photo = item.heroImage.src ? item.heroImage : item.image;
  const gallery = item.gallery.filter((image) => image.src);
  const external = talk.startsWith("https://");
  return (
    <dialog id={id} data-window aria-labelledby={`${id}-title`} className="cd-dialog">
      <div className="cd-bar">
        <p className="cd-name" aria-hidden="true">{item.title}</p>
        <button type="button" data-window-close aria-label={labels.back} className="cd-back">
          <ChevronLeft className="cd-back-icon" aria-hidden="true" /><span className="cd-back-label">{labels.back}</span>
        </button>
        <button type="button" data-window-close aria-label={labels.close} className="cd-close"><X aria-hidden="true" /></button>
      </div>

      <div className="cd-body">
        <div className="cd-frame">
          <h3 id={`${id}-title`} tabIndex={-1} className="cd-heading">{item.lead || item.title}</h3>
          {photo.src ? (
            <div className="cd-media">
              <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1100px) 60rem, 100vw" className="object-cover" />
              <p className="cd-media-title">{item.title}</p>
            </div>
          ) : null}
          {paragraphs.map((paragraph, index) => <p key={index} className={index === 0 ? "cd-intro" : undefined}>{paragraph}</p>)}
          {item.highlights.length ? (
            <section aria-labelledby={`${id}-included`} className="cd-box">
              <h4 id={`${id}-included`} className="cd-subtitle">{labels.included}</h4>
              <ul className="cd-points">
                {item.highlights.map((point, index) => (
                  <li key={index} className="sx-why-item">
                    <span className="sx-why-mark" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {item.bestTime ? <p className="cd-when"><CalendarDays aria-hidden="true" /><span><strong>{labels.bestTime}:</strong> {item.bestTime}</span></p> : null}
          {gallery.length ? (
            <ul className="cd-gallery">
              {gallery.map((image, index) => (
                <li key={index} className="cd-media cd-shot"><Image src={image.src} alt={image.alt} fill sizes="(min-width: 640px) 30rem, 100vw" className="object-cover" /></li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <div className="cd-cta">
        <a href={talk} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className="btn btn-primary">
          {labels.talk} {item.title}{external ? <span className="sr-only"> (נפתח בלשונית חדשה)</span> : null}
        </a>
      </div>
    </dialog>
  );
}
