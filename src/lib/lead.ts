import { z } from "zod";

const line = (max: number) => z.string().trim().max(max).regex(/^[^\r\n]*$/);

/** One schema for the browser and the server, so both agree on what a valid inquiry is. */
export const leadSchema = z.object({
  name: line(100).min(2, "נא לכתוב שם מלא."),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{9,20}$/, "נא לכתוב מספר טלפון תקין."),
  email: z.union([z.literal(""), z.email("כתובת האימייל לא נראית תקינה.").max(200)]),
  tripType: line(60),
  destination: line(160),
  travelers: z.string().trim().regex(/^[0-9]{1,3}$/, "נא לכתוב את מספר הנוסעים."),
  party: line(160),
  dates: line(120),
  flexible: z.enum(["", "כן", "לא", "טרם החלטנו"]),
  notes: z.string().trim().max(1500),
});

export type LeadValues = z.infer<typeof leadSchema>;
export type LeadErrors = Partial<Record<keyof LeadValues, string>>;

export const emptyLead: LeadValues = { name: "", phone: "", email: "", tripType: "", destination: "", travelers: "", party: "", dates: "", flexible: "", notes: "" };

export function validateLead(values: LeadValues): { data?: LeadValues; errors: LeadErrors } {
  const result = leadSchema.safeParse(values);
  if (result.success) return { data: result.data, errors: {} };
  const errors: LeadErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof LeadValues;
    errors[key] ??= /[֐-׿]/.test(issue.message) ? issue.message : "הערך בשדה זה אינו תקין.";
  }
  return { errors };
}

/** The ready-made WhatsApp message. Only filled fields are included. */
export function leadMessage(lead: LeadValues, brand: string): string {
  const rows: [string, string][] = [
    ["שם", lead.name], ["טלפון", lead.phone], ["אימייל", lead.email], ["מה מתכננים", lead.tripType],
    ["יעד או סגנון", lead.destination], ["מספר נוסעים", lead.travelers], ["הרכב הנוסעים", lead.party],
    ["מועד מועדף", lead.dates], ["גמישות בתאריכים", lead.flexible], ["בקשות מיוחדות", lead.notes],
  ];
  return [`שלום ${brand}, אשמח להצעה לחופשה:`, ...rows.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`)].join("\n");
}
