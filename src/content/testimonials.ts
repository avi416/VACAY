/** Real client testimonials only (first name, destination, quote), added with the client's consent. Never invent one:
    while the list is empty, the section is not rendered at all. */
export type Testimonial = { name: string; destination: string; text: string };

export const testimonialsSection = {
  title: "המלצות",
  // DRAFT copy, pending owner approval
  intro: "מה מספרים מי שכבר חזרו מחופשה איתנו.",
};

export const testimonials: Testimonial[] = [];
