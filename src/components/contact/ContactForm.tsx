"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useId, useState, useSyncExternalStore, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ButtonContent, buttonClass } from "@/components/ui/Button";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { contactFormCopy as copy, inquiry } from "@/content/contact";
import { useWhatsapp } from "@/components/sections/WhatsappSettings";
import { whatsappCta } from "@/content/site";
import { fieldMaxLength, MAX_PASSENGERS, parsePrefill, validateContact, type ContactErrors, type ContactPrefill, type ContactValues } from "@/lib/contact-validation";
import { buildWhatsappMessage, buildWhatsappUrl, FIELD_ORDER, isCruiseType } from "@/lib/whatsapp";
import { cn } from "@/lib/styles";

/** QA-Q7: the lock ends on `pageshow` (back from WhatsApp) or after 4s at the latest. */
export const UNLOCK_MS = 4000;

type Key = keyof ContactValues;
const { fields } = inquiry;
// CNT-6: passengers is optional.
const required = new Set<Key>(["name", "phone"]);
const initialValues: ContactValues = {
  name: "", phone: "", email: "", type: "", topic: "", passengers: "", party: "", when: "",
  flex: "", notes: "", port: "", cabin: "",
};
const subscribe = () => () => {};
/** Fieldset legends (owner: forms use fieldset + legend). */
const GROUPS = { contact: "פרטי קשר", trip: "פרטי הנסיעה" } as const;
/* design-spec v2.2 M8: one field height. The fluid py-xs plus the 1.65 body line height made inputs 62px at 1440 while
   selects (which ignore line-height) stayed at the 52px floor, so single-line fields take their height from the floor only. */
// An invalid field gets a 2px danger border on top of the icon and the message (never colour alone).
const fieldClass = "w-full rounded-media border border-edge bg-navy-900 px-m text-body text-mist placeholder:text-subtle hover:border-teal focus-visible:border-gold-light aria-invalid:border-2 aria-invalid:border-danger";
// An explicit block size too: iOS Safari sizes a native select by its own metrics, so a min height alone left it shorter.
const controlClass = cn(fieldClass, "min-h-[max(44px,3.25rem)] [block-size:max(44px,3.25rem)] py-0");
const textareaClass = cn(fieldClass, "min-h-[9rem] py-xs");

/** The error mark (lucide "circle-alert" geometry, inline: lucide-react is not a dependency of this project). */
function ErrorIcon() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  );
}

/** The summary line: how many fields to fix, in Hebrew. */
const fixCount = (count: number) => (count === 1 ? "נא לתקן שדה אחד:" : `נא לתקן ${count} שדות:`);

/** Latin names (VACAY, WhatsApp, Meta) as isolated LTR islands inside Hebrew text. */
function withBdi(text: string): ReactNode[] {
  return text.split(/([A-Za-z]+)/).map((part, index) => (index % 2 ? <bdi key={index}>{part}</bdi> : part));
}

/** Reads `?type=&topic=` on the client only; it renders nothing (handoff-dev §2.3/6). */
function PrefillReader({ onPrefill }: { onPrefill: (prefill: ContactPrefill) => void }) {
  const searchParams = useSearchParams();
  useEffect(() => { onPrefill(parsePrefill(searchParams)); }, [searchParams, onPrefill]);
  return null;
}

/** E6 U-E2: the title, intro and submit label come from the managed `contactPage.form` (server props); field labels and
    the privacy wording stay in code (E6-D1). Defaults to the in-code copy (the same values as the content defaults). */
type FormCopy = { title: string; intro: string; submit: string };

export function ContactForm({ copy: formCopy = inquiry }: { copy?: FormCopy } = {}) {
  const base = useId();
  const wa = useWhatsapp();
  const isHydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [url, setUrl] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const applyPrefill = useCallback((prefill: ContactPrefill) => setValues((current) => ({ ...current, ...prefill })), []);
  const isCruise = isCruiseType(values.type);

  useEffect(() => {
    if (!isLocked) return;
    const release = () => setIsLocked(false);
    const timer = window.setTimeout(release, UNLOCK_MS);
    window.addEventListener("pageshow", release);
    return () => { window.clearTimeout(timer); window.removeEventListener("pageshow", release); };
  }, [isLocked]);

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const next = { ...values, [event.target.name]: event.target.value };
    setValues(next);
    // Re-check only the fields that already show an error, so fixing a field clears its message.
    if (Object.keys(errors).length) {
      const fresh = validateContact(next);
      setErrors(Object.fromEntries(Object.keys(errors).flatMap((key) => fresh[key as Key] ? [[key, fresh[key as Key]]] : [])));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLocked) return;
    const found = validateContact(values);
    setErrors(found);
    const first = FIELD_ORDER.find((key) => found[key]);
    if (first) {
      (event.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    const target = buildWhatsappUrl(buildWhatsappMessage(values, wa.whatsappGreeting), wa.whatsapp);
    setUrl(target);
    setIsLocked(true);
    window.location.assign(target);
  }

  const id = (key: Key) => `${base}-${key}`;
  const control = (key: Key) => ({
    id: id(key), name: key, value: values[key], onChange: handleChange, className: controlClass,
    required: required.has(key) || undefined,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": [key === "notes" && `${id(key)}-hint`, errors[key] && `${id(key)}-error`].filter(Boolean).join(" ") || undefined,
  });
  const maxLength = (key: keyof typeof fieldMaxLength) => ({ maxLength: fieldMaxLength[key] });
  const field = (key: Key, input: ReactNode, wide = false) => (
    <div key={key} className={cn("flex flex-col gap-3xs", wide && "col-span-full")}>
      <label htmlFor={id(key)} className="text-body font-bold text-mist">
        {fields[key].label}{required.has(key) ? <span aria-hidden="true"> *</span> : null}
      </label>
      {input}
      {key === "notes" ? <p id={`${id(key)}-hint`} className="text-small text-muted">{copy.notesHint}</p> : null}
      {errors[key] ? <p id={`${id(key)}-error`} className="flex items-center gap-3xs text-small font-bold text-danger"><ErrorIcon />{errors[key]}</p> : null}
    </div>
  );
  const select = (key: "type" | "flex" | "cabin") => field(key,
    <select {...control(key)}><option value="">{fields[key].emptyOption}</option>{fields[key].options.map((option) => <option key={option} value={option}>{option}</option>)}</select>);
  const text = (key: "name" | "topic" | "party" | "when" | "port", autoComplete?: string) => field(key,
    <input {...control(key)} type="text" autoComplete={autoComplete} {...maxLength(key)} placeholder={fields[key].placeholder} />);
  // `min-w-0`: a fieldset's default min-inline-size is its content, which would push the grid out of a narrow cube.
  const group = (legend: string, children: ReactNode) => (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-s p-0 text-h4 font-extrabold text-mist">{legend}</legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-s">{children}</div>
    </fieldset>
  );
  const errorList = FIELD_ORDER.filter((key) => errors[key]);

  return (
    <form noValidate method="post" onSubmit={handleSubmit} aria-labelledby={`${base}-title`} className="flex flex-col gap-m">
      <Suspense fallback={null}><PrefillReader onPrefill={applyPrefill} /></Suspense>
      <h2 id={`${base}-title`} className="text-h3 font-extrabold text-mist">{formCopy.title}</h2>
      <p className="text-body text-muted">{formCopy.intro}</p>
      <div role="alert" className="text-body text-danger">
        {errorList.length ? <>
          <p className="flex items-center gap-3xs font-bold"><ErrorIcon />{fixCount(errorList.length)}</p>
          <ul className="flex list-disc flex-col gap-3xs ps-m">
            {errorList.map((key) => <li key={key}>{fields[key].label}: {errors[key]}</li>)}
          </ul>
        </> : null}
      </div>
      {/* Owner: related fields are grouped in <fieldset> + <legend>, so a screen reader announces the group with each field. */}
      {group(GROUPS.contact, <>
        {text("name", "name")}
        {field("phone", <PhoneInput {...control("phone")} placeholder={fields.phone.placeholder} />)}
        {field("email", <input {...control("email")} type="email" dir="ltr" autoComplete="email" inputMode="email" {...maxLength("email")} placeholder={fields.email.placeholder} />)}
      </>)}
      {group(GROUPS.trip, <>
        {select("type")}
        {text("topic", "off")}
        {field("passengers", <input {...control("passengers")} type="number" inputMode="numeric" min={1} max={MAX_PASSENGERS} placeholder={fields.passengers.placeholder} />)}
        {text("party", "off")}
        {text("when", "off")}
        {select("flex")}
        {isCruise ? text("port", "off") : null}
        {isCruise ? select("cabin") : null}
        {field("notes", <textarea {...control("notes")} className={textareaClass} autoComplete="off" rows={4} {...maxLength("notes")} placeholder={fields.notes.placeholder} />, true)}
      </>)}
      <div className="flex flex-col items-start gap-s">
        {/* CNT-1: read before the action; the button points at it for assistive technology. */}
        <div id={`${base}-notice`} className="flex flex-col gap-3xs text-small text-muted">
          <p>{withBdi(copy.notice[0])}</p>
          <p>{withBdi(copy.notice[1])} <Link href={copy.privacy.href} className="text-teal underline">{copy.privacy.label}</Link></p>
        </div>
        <button type="submit" disabled={!isHydrated || isLocked} aria-describedby={`${base}-notice`} className={buttonClass("primary", undefined, "submit")}>
          <ButtonContent>{isLocked ? copy.opening : formCopy.submit}</ButtonContent>
        </button>
        <noscript><a href={buildWhatsappUrl(wa.whatsappGreeting, wa.whatsapp)} className="text-body text-teal underline">{whatsappCta.label}</a></noscript>
        <div role="status" className="flex flex-col gap-3xs text-body text-mist">
          {url ? <>
            <p>{copy.status}</p>
            <p>{copy.fallback.lead} <a href={url} rel="noopener noreferrer" className="text-teal underline">{copy.fallback.link}</a></p>
          </> : null}
        </div>
      </div>
    </form>
  );
}
