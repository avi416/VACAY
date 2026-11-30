import { z } from "zod";

const line = (max: number) => z.string().trim().max(max).regex(/^[^\r\n]*$/);

/** One schema for the browser and the server, so both agree on what a valid inquiry is. */
export const leadSchema = z.object({
  name: line(100).min(2),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{9,20}$/),
  email: z.union([z.literal(""), z.email().max(200)]),
  tripType: line(60),
  destination: line(160),
  travelers: z.string().trim().regex(/^[0-9]{1,3}$/),
  party: line(160),
  dates: line(120),
  // One of the answers set in the admin, so any short line.
  flexible: line(40),
  notes: z.string().trim().max(1500),
});

export type LeadValues = z.infer<typeof leadSchema>;
export type LeadErrors = Partial<Record<keyof LeadValues, string>>;

export const emptyLead: LeadValues = { name: "", phone: "", email: "", tripType: "", destination: "", travelers: "", party: "", dates: "", flexible: "", notes: "" };

/** What the visitor reads under a field that is not filled in right. The wording is set in the admin. */
export type LeadMessages = { name: string; phone: string; email: string; travelers: string; other: string };

export function validateLead(values: LeadValues, messages: LeadMessages): { data?: LeadValues; errors: LeadErrors } {
  const result = leadSchema.safeParse(values);
  if (result.success) return { data: result.data, errors: {} };
  const errors: LeadErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof LeadValues;
    errors[key] ??= (key in messages ? messages[key as keyof LeadMessages] : "") || messages.other;
  }
  return { errors };
}

/** The opening line and the title of each row of the WhatsApp message, as set in the admin. */
export type LeadLabels = { intro: string } & Record<keyof LeadValues, string>;

/** The ready-made WhatsApp message. Only filled fields are included. */
export function leadMessage(lead: LeadValues, labels: LeadLabels): string {
  const order: (keyof LeadValues)[] = ["name", "phone", "email", "tripType", "destination", "travelers", "party", "dates", "flexible", "notes"];
  const rows = order.filter((key) => lead[key]).map((key) => (labels[key] ? `${labels[key]}: ${lead[key]}` : lead[key]));
  return [labels.intro, ...rows].filter(Boolean).join("\n");
}
