import { testimonials, testimonialsSection, type Testimonial } from "@/content/testimonials";
import type { Heading } from "@/lib/content/pages-model";
import { cn, container } from "@/lib/styles";
import { SplitHeading } from "./Blocks";

/** "המלצות": quotes on the white page with a thin edge rule above each (the /cruises future-cruises items).
    Nothing at all while there is no real testimonial. E6 U-E1: the heading is `vacationsPage.headings.testimonials`. */
export function Testimonials({ items = testimonials, heading = testimonialsSection }: { items?: Testimonial[]; heading?: Heading }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="testimonials-title" className={cn("scroll-mt-24 pt-(--section-y)", container)}>
      <div className="mb-xl flex flex-col items-center gap-s text-center">
        <SplitHeading id="testimonials-title">{heading.title}</SplitHeading>
        {heading.intro ? <p className="text-small text-subtle">{heading.intro}</p> : null}
      </div>
      <ul className="grid gap-xl xl:grid-cols-2">
        {items.map((item) => (
          <li key={`${item.name}:${item.text}`} className="border-t border-edge pt-s">
            <figure className="grid content-start gap-2xs">
              <blockquote className="max-w-[65ch]"><p>{item.text}</p></blockquote>
              <figcaption className="text-small text-subtle">{item.name}, <bdi>{item.destination}</bdi></figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
