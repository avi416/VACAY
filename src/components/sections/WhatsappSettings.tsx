"use client";
import { createContext, useContext, type ReactNode } from "react";
import { whatsappDefaults, type WhatsappSettings } from "@/content/site";

// E4-13b: the root layout reads the published settings once; the client cards, dialogs and the form read them here.
const WhatsappContext = createContext<WhatsappSettings>(whatsappDefaults);

export function WhatsappProvider({ value, children }: { value: WhatsappSettings; children: ReactNode }) {
  return <WhatsappContext value={value}>{children}</WhatsappContext>;
}

export const useWhatsapp = (): WhatsappSettings => useContext(WhatsappContext);
