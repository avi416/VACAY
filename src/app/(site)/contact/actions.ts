"use server";

import { leadSchema, type LeadValues } from "@/lib/lead";
import { addLead } from "@/lib/store";

/**
 * Saves an inquiry so it appears in the admin. The visitor continues to WhatsApp either way,
 * so a storage failure is reported but never blocks them.
 */
export async function saveLead(values: LeadValues, trap: string): Promise<{ ok: boolean }> {
  // Bots fill the hidden field; pretend success and store nothing.
  if (trap) return { ok: true };
  const parsed = leadSchema.safeParse(values);
  if (!parsed.success) return { ok: false };
  try {
    await addLead({ ...parsed.data, source: "contact-form" });
    return { ok: true };
  } catch (error) {
    console.error("Saving lead failed", error);
    return { ok: false };
  }
}
