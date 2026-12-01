"use client";

import type { ComponentProps, FormEvent } from "react";
import { MAX_PHONE, PHONE_PATTERN } from "@/lib/contact-validation";

const INVALID = /[^0-9+\- ]/g;

/** Drops characters a phone number cannot hold and keeps the caret where it was (EM U7b L3). */
function clean(event: FormEvent<HTMLInputElement>) {
  const input = event.currentTarget;
  const next = input.value.replace(INVALID, "").slice(0, MAX_PHONE);
  if (next === input.value) return;
  const caret = input.selectionStart === null ? null : input.value.slice(0, input.selectionStart).replace(INVALID, "").length;
  input.value = next;
  if (caret !== null) input.setSelectionRange(Math.min(caret, next.length), Math.min(caret, next.length));
}

/** Phone / WhatsApp field (handoff-dev §2.3, WA-05): digits, "+", spaces and dashes; leading zeroes kept. */
export function PhoneInput(props: ComponentProps<"input">) {
  return <input {...props} type="tel" dir="ltr" inputMode="tel" autoComplete="tel" maxLength={MAX_PHONE} pattern={PHONE_PATTERN.source.slice(1, -1)}
    onInput={(event) => { clean(event); props.onInput?.(event); }} />;
}
