"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, Minus, Plane, Plus, Ship, type LucideIcon } from "lucide-react";
import { saveLead } from "@/app/(site)/contact/actions";
import { ArrowIcon } from "@/components/layout/HeroFrame";
import { BrandIcon } from "@/components/ui/Icon";
import { emptyLead, leadMessage, validateLead, type LeadErrors, type LeadValues } from "@/lib/lead";
import type { SiteContent } from "@/lib/content/model";
import { routes } from "@/lib/links";
import { trackMetaLead } from "@/lib/meta-pixel";

type Props = {
  tripTypes: string[];
  button: string;
  note: string;
  whatsappNumber: string;
  t: SiteContent["ui"]["form"];
  /** A campaign page already knows what the visitor wants, so the first question is skipped. */
  presetTripType?: string;
  presetDestination?: string;
  /** Recorded with the inquiry so the admin shows which page it came from. */
  source?: string;
  /** `steps`: one question per screen (campaign pages). `sheet`: every field on one screen, in two groups (the contact page). */
  layout?: "steps" | "sheet";
  /** Sheet only: the form's own heading and intro, shown on phones and read out on a desktop. */
  title?: string;
  intro?: string;
};

type Step = "type" | "where" | "when" | "contact";
const typeIcons: LucideIcon[] = [Plane, Ship, Compass];
/** Which question asks for each field, so a validation problem opens the right screen. */
const fieldStep: Partial<Record<keyof LeadValues, Step>> = { tripType: "type", destination: "where", travelers: "when", party: "when", dates: "when", flexible: "when", name: "contact", phone: "contact", email: "contact", notes: "contact" };

const input = "mt-2 block w-full rounded-xl border border-navy-800/20 bg-ice px-4 py-3.5 text-xl text-navy-800 placeholder:text-lg placeholder:text-slate/55 transition-colors focus:border-teal-600 focus:outline-none focus:ring-0 aria-[invalid=true]:border-red-600";
const chip = (on: boolean) => `inline-flex min-h-12 items-center gap-2 rounded-full border px-5 text-lg font-semibold transition-colors ${on ? "border-navy-800 bg-navy-800 text-white" : "border-navy-800/30 text-navy-800 hover:border-navy-800"}`;
const label = "block text-sm font-semibold tracking-wide text-teal-700";

/** The inquiry, one question per screen: a tap to answer, a short form only at the end. */
export function ContactForm({ tripTypes, button, note, whatsappNumber, t, presetTripType, presetDestination, source, layout = "steps", title, intro }: Props) {
  const sheet = layout === "sheet";
  const id = useId();
  const steps: Step[] = [...(tripTypes.length && !presetTripType ? (["type"] as const) : []), "where", "when", "contact"];
  const [step, setStep] = useState(0);
  // The full form leaves the number of travellers empty, with 2 shown as a hint and used when nothing is typed.
  const startTravelers = sheet ? "" : "2";
  const [values, setValues] = useState<LeadValues>({ ...emptyLead, travelers: startTravelers, tripType: presetTripType ?? "", destination: presetDestination ?? "" });
  const [errors, setErrors] = useState<LeadErrors>({});
  const [trap, setTrap] = useState("");
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const current = steps[Math.min(step, steps.length - 1)];

  useEffect(() => {
    // A link such as /contact?topic=מלונות&dates=אוגוסט&travelers=4 arrives with the answers filled in.
    const query = new URLSearchParams(window.location.search);
    const topic = query.get("topic")?.trim().slice(0, 160) ?? "";
    const dates = query.get("dates")?.trim().slice(0, 120) ?? "";
    const travelers = (query.get("travelers") ?? "").replace(/[^0-9]/g, "").slice(0, 3);
    if (!topic && !dates && !travelers) return;
    // The longest answer the topic starts with ("קרוז בשילוב טיול קיים" before "קרוז"); what follows it, after a colon, is the destination.
    const type = [...tripTypes].sort((a, b) => b.length - a.length).find((option) => option && topic.startsWith(option));
    const destination = type ? topic.slice(type.length).replace(/^\s*[:\-–]?\s*/, "") : topic;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues((previous) => ({ ...previous, dates: dates || previous.dates, travelers: travelers || previous.travelers, tripType: type ?? previous.tripType, destination: destination || previous.destination }));
    if (type && steps[0] === "type") setStep(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read the address once, on arrival
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    // On a phone the next question may start above the screen; bring its top into view.
    const top = root.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight * 0.4) root.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step]);

  const set = <K extends keyof LeadValues>(key: K, value: LeadValues[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  };
  const go = (next: number) => { moved.current = true; setStep(Math.max(0, Math.min(steps.length - 1, next))); };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!sheet && current !== "contact") { go(step + 1); return; }
    const result = validateLead(values.travelers ? values : { ...values, travelers: "2" }, { name: t.errorName, phone: t.errorPhone, email: t.errorEmail, travelers: t.errorTravelers, other: t.errorOther });
    if (!result.data) {
      setErrors(result.errors);
      const first = (Object.keys(result.errors) as (keyof LeadValues)[])[0];
      const where = !sheet && first ? steps.indexOf(fieldStep[first] ?? "contact") : -1;
      if (where >= 0 && where !== step) go(where);
      else requestAnimationFrame(() => document.getElementById(`${id}-${first}`)?.focus());
      return;
    }
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(leadMessage(result.data, t.whatsapp))}`;
    // Open WhatsApp inside the click itself; browsers block windows opened after a wait.
    const opened = whatsappNumber ? window.open(url, "_blank") : null;
    if (opened) opened.opener = null;
    setBusy(true);
    try { await saveLead(result.data, trap, source); } catch { /* WhatsApp is the main channel; saving is a bonus. */ }
    trackMetaLead();
    setBusy(false);
    setSent(url);
    if (whatsappNumber && !opened) window.location.assign(url);
  }

  if (sent) {
    return (
      <div role="status" className="py-10 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#128c4b] text-white"><BrandIcon name="whatsapp" className="size-9" /></span>
        <h2 className="mt-6 text-4xl font-medium text-navy-800">{t.successTitle}</h2>
        <p className="mx-auto mt-3 max-w-md text-xl leading-relaxed text-slate">{t.successText}</p>
        {whatsappNumber ? <a href={sent} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-8"><BrandIcon name="whatsapp" className="size-5" />{t.successButton}</a> : null}
        <div><button type="button" onClick={() => { setSent(""); setStep(0); setValues({ ...emptyLead, travelers: startTravelers, tripType: presetTripType ?? "", destination: presetDestination ?? "" }); }} className="mt-5 inline-block py-2 font-semibold text-teal-700 underline underline-offset-4">{t.again}</button></div>
      </div>
    );
  }

  const field = (key: keyof LeadValues) => ({ id: `${id}-${key}`, name: key, "aria-invalid": Boolean(errors[key]), "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined });
  const error = (key: keyof LeadValues) => (errors[key] ? <p id={`${id}-${key}-error`} className={sheet ? "hx-error" : "mt-1.5 font-semibold text-red-700"}>{errors[key]}</p> : null);
  const titles: Record<Step, string> = { type: t.tripType, where: t.destinationQuestion, when: t.whenQuestion, contact: t.contactQuestion };
  const travelers = Number(values.travelers) || 1;
  const trapField = (
    <div aria-hidden="true" className="absolute size-px overflow-hidden opacity-0 [clip-path:inset(50%)]">
      <label>נא להשאיר ריק<input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} /></label>
    </div>
  );

  if (sheet) {
    // Every field at once, in two groups: how to reach you, and the trip. The look follows the reference design (app/hero.css):
    // phones, navy words on the white page; desktop, white words straight on the darkened photograph.
    const s = t.sheet;
    const star = <span aria-hidden="true"> *</span>;
    const notice = `${id}-notice`;
    return (
      <form onSubmit={submit} noValidate aria-labelledby={title ? `${id}-title` : undefined} className="hx-form">
        {title ? <h2 id={`${id}-title`} className="hx-form-title">{title}</h2> : null}
        {intro ? <p className="hx-form-intro">{intro}</p> : null}
        {/* Kept even when empty, like the reference design: a place for a message about the whole form. */}
        <div role="alert" className="hx-alert" />

        <fieldset>
          <legend className="hx-legend">{s.contactGroup}</legend>
          <div className="hx-fields">
            <div className="hx-field">
              <label htmlFor={`${id}-name`} className="hx-label">{s.name}{star}</label>
              <input {...field("name")} type="text" required maxLength={90} autoComplete="name" value={values.name} onChange={(event) => set("name", event.target.value)} placeholder={s.namePlaceholder} className="hx-input" />
              {error("name")}
            </div>
            <div className="hx-field">
              <label htmlFor={`${id}-phone`} className="hx-label">{s.phone}{star}</label>
              <input {...field("phone")} type="tel" required dir="ltr" inputMode="tel" maxLength={23} autoComplete="tel" value={values.phone} onChange={(event) => set("phone", event.target.value)} placeholder={s.phonePlaceholder} className="hx-input text-right" />
              {error("phone")}
            </div>
            <div className="hx-field">
              <label htmlFor={`${id}-email`} className="hx-label">{s.email}</label>
              <input {...field("email")} type="email" dir="ltr" maxLength={120} autoComplete="email" value={values.email} onChange={(event) => set("email", event.target.value)} placeholder={s.emailPlaceholder} className="hx-input text-right" />
              {error("email")}
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="hx-legend">{s.tripGroup}</legend>
          <div className="hx-fields">
            {tripTypes.length ? (
              <div className="hx-field">
                <label htmlFor={`${id}-tripType`} className="hx-label">{s.tripType}</label>
                <select {...field("tripType")} value={values.tripType} onChange={(event) => set("tripType", event.target.value)} className="hx-input">
                  <option value="">{s.chooseType}</option>
                  {tripTypes.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                {error("tripType")}
              </div>
            ) : null}
            <div className="hx-field">
              <label htmlFor={`${id}-destination`} className="hx-label">{s.destination}</label>
              <input {...field("destination")} type="text" maxLength={160} value={values.destination} onChange={(event) => set("destination", event.target.value)} placeholder={s.destinationPlaceholder} className="hx-input" />
              {error("destination")}
            </div>
            <div className="hx-field">
              <label htmlFor={`${id}-travelers`} className="hx-label">{s.travelers}</label>
              <input {...field("travelers")} type="number" min={1} max={50} inputMode="numeric" placeholder="2" value={values.travelers} onChange={(event) => set("travelers", event.target.value.replace(/[^0-9]/g, "").slice(0, 2))} className="hx-input" />
              {error("travelers")}
            </div>
            <div className="hx-field">
              <label htmlFor={`${id}-party`} className="hx-label">{s.party}</label>
              <input {...field("party")} type="text" maxLength={120} value={values.party} onChange={(event) => set("party", event.target.value)} placeholder={s.partyPlaceholder} className="hx-input" />
              {error("party")}
            </div>
            <div className="hx-field">
              <label htmlFor={`${id}-dates`} className="hx-label">{s.dates}</label>
              <input {...field("dates")} type="text" maxLength={80} value={values.dates} onChange={(event) => set("dates", event.target.value)} placeholder={s.datesPlaceholder} className="hx-input" />
              {error("dates")}
            </div>
            {t.flexibleOptions.length ? (
              <div className="hx-field">
                <label htmlFor={`${id}-flexible`} className="hx-label">{s.flexible}</label>
                <select {...field("flexible")} value={values.flexible} onChange={(event) => set("flexible", event.target.value)} className="hx-input">
                  <option value="">{s.choose}</option>
                  {t.flexibleOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>
            ) : null}
            <div className="hx-field hx-field-full">
              <label htmlFor={`${id}-notes`} className="hx-label">{s.notes}</label>
              <textarea {...field("notes")} rows={4} maxLength={500} aria-describedby={s.notesHint ? `${id}-notes-hint` : undefined} value={values.notes} onChange={(event) => set("notes", event.target.value)} placeholder={s.notesPlaceholder} className="hx-input" />
              {s.notesHint ? <p id={`${id}-notes-hint`} className="hx-hint">{s.notesHint}</p> : null}
              {error("notes")}
            </div>
          </div>
        </fieldset>

        {trapField}

        <div className="hx-end">
          {s.dataNote || note || s.privacy ? (
            <div id={notice} className="hx-notice">
              {s.dataNote ? <p className="hx-data-note">{s.dataNote}</p> : null}
              {note || s.privacy ? <p>{note}{note && s.privacy ? " " : ""}{s.privacy ? <Link href={routes.privacy}>{s.privacy}</Link> : null}</p> : null}
            </div>
          ) : null}
          <button type="submit" disabled={busy} aria-describedby={s.dataNote || note || s.privacy ? notice : undefined} className="hx-submit">
            <span>{busy ? t.sending : button}</span><ArrowIcon />
          </button>
          <div role="status" className="hx-status" />
        </div>
      </form>
    );
  }

  return (
    <div ref={root} className="scroll-mt-28">
      {/* Progress */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold tabular-nums text-teal-700" aria-live="polite">{t.stepWord} {step + 1} {t.ofWord} {steps.length}</p>
        {step > 0 ? <button type="button" onClick={() => go(step - 1)} className="inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold text-navy-800 hover:text-teal-700"><ArrowRight className="size-4" aria-hidden="true" />{t.back}</button> : <span />}
      </div>
      <div aria-hidden="true" className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
        {steps.map((name, index) => <span key={name} className={`h-1.5 rounded-full transition-colors duration-500 ${index <= step ? "bg-teal-500" : "bg-navy-800/10"}`} />)}
      </div>

      <form onSubmit={submit} noValidate className="relative mt-8">
        <h3 ref={heading} tabIndex={-1} className="font-display text-3xl leading-tight text-navy-800 outline-none sm:text-4xl">{titles[current]}</h3>

        {current === "type" ? (
          <div className="mt-6 grid gap-3">
            {tripTypes.map((option, index) => {
              const Glyph = typeIcons[index % typeIcons.length];
              const on = values.tripType === option;
              return (
                <button key={option} type="button" aria-pressed={on} onClick={() => { set("tripType", option); go(step + 1); }}
                  className={`flex min-h-20 items-center gap-4 rounded-xl border-2 px-5 text-right transition-colors ${on ? "border-navy-800 bg-navy-800 text-white" : "border-navy-800/15 bg-ice text-navy-800 hover:border-navy-800"}`}>
                  <span className={`grid size-12 shrink-0 place-items-center rounded-full ${on ? "bg-white/15" : "bg-white"}`}><Glyph className="size-6" aria-hidden="true" /></span>
                  <span className="flex-1 text-xl font-semibold">{option}</span>
                  <ArrowLeft className="size-5 opacity-50" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        ) : null}

        {current === "where" ? (
          <div className="mt-6">
            <div className="flex flex-wrap gap-2.5">
              {t.destinationOptions.map((option) => (
                <button key={option} type="button" aria-pressed={values.destination === option} onClick={() => set("destination", values.destination === option ? "" : option)} className={chip(values.destination === option)}>
                  {values.destination === option ? <Check className="size-4" aria-hidden="true" /> : null}{option}
                </button>
              ))}
              {t.notSure ? (
                <button type="button" aria-pressed={values.destination === t.notSure} onClick={() => set("destination", values.destination === t.notSure ? "" : t.notSure)} className={chip(values.destination === t.notSure)}>
                  {values.destination === t.notSure ? <Check className="size-4" aria-hidden="true" /> : null}{t.notSure}
                </button>
              ) : null}
            </div>
            <label htmlFor={`${id}-destination`} className={`${label} mt-7`}>{t.destination}</label>
            <input {...field("destination")} type="text" value={values.destination} onChange={(event) => set("destination", event.target.value)} placeholder={t.destinationPlaceholder} className={input} />
            {error("destination")}
          </div>
        ) : null}

        {current === "when" ? (
          <div className="mt-6 grid gap-7">
            <div>
              <p id={`${id}-travelers-label`} className={label}>{t.travelers}</p>
              <div className="mt-2 inline-flex items-center rounded-full border border-navy-800/20 bg-ice p-1.5" role="group" aria-labelledby={`${id}-travelers-label`}>
                <button type="button" onClick={() => set("travelers", String(Math.max(1, travelers - 1)))} disabled={travelers <= 1} aria-label="פחות נוסעים" className="grid size-12 place-items-center rounded-full bg-white text-navy-800 shadow-card disabled:opacity-40"><Minus className="size-5" aria-hidden="true" /></button>
                <output id={`${id}-travelers`} aria-live="polite" className="min-w-16 text-center font-display text-3xl tabular-nums text-navy-800">{travelers}</output>
                <button type="button" onClick={() => set("travelers", String(Math.min(99, travelers + 1)))} disabled={travelers >= 99} aria-label="יותר נוסעים" className="grid size-12 place-items-center rounded-full bg-white text-navy-800 shadow-card disabled:opacity-40"><Plus className="size-5" aria-hidden="true" /></button>
              </div>
              {error("travelers")}
            </div>
            {t.partyOptions.length ? (
              <fieldset>
                <legend className={label}>{t.party}</legend>
                <div className="mt-2 flex flex-wrap gap-2.5">
                  {t.partyOptions.map((option) => (
                    <button key={option} type="button" aria-pressed={values.party === option} onClick={() => set("party", values.party === option ? "" : option)} className={chip(values.party === option)}>{option}</button>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <div>
              <label htmlFor={`${id}-dates`} className={label}>{t.dates}</label>
              <input {...field("dates")} type="text" value={values.dates} onChange={(event) => set("dates", event.target.value)} placeholder={t.datesPlaceholder} className={input} />
              {error("dates")}
            </div>
            <fieldset>
              <legend className={label}>{t.flexible}</legend>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {t.flexibleOptions.map((option) => (
                  <button key={option} type="button" aria-pressed={values.flexible === option} onClick={() => set("flexible", values.flexible === option ? "" : option)} className={chip(values.flexible === option)}>{option}</button>
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}

        {current === "contact" ? (
          <div className="mt-6 grid gap-6">
            <div>
              <label htmlFor={`${id}-name`} className={label}>{t.name} <span aria-hidden="true" className="text-teal-600">*</span></label>
              <input {...field("name")} type="text" required autoComplete="name" value={values.name} onChange={(event) => set("name", event.target.value)} className={input} />
              {error("name")}
            </div>
            <div>
              <label htmlFor={`${id}-phone`} className={label}>{t.phone} <span aria-hidden="true" className="text-teal-600">*</span></label>
              <input {...field("phone")} type="tel" required dir="ltr" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(event) => set("phone", event.target.value)} className={`${input} text-right`} />
              {error("phone")}
            </div>
            <div>
              <label htmlFor={`${id}-email`} className={label}>{t.email}</label>
              <input {...field("email")} type="email" dir="ltr" autoComplete="email" value={values.email} onChange={(event) => set("email", event.target.value)} className={`${input} text-right`} />
              {error("email")}
            </div>
            <div>
              <label htmlFor={`${id}-notes`} className={label}>{t.notes}</label>
              <textarea {...field("notes")} rows={3} value={values.notes} onChange={(event) => set("notes", event.target.value)} className={input} />
              {error("notes")}
            </div>
          </div>
        ) : null}

        {trapField}

        {current === "type" ? null : current === "contact" ? (
          <>
            <button type="submit" disabled={busy} className="btn btn-whatsapp mt-9 w-full !min-h-16 !text-xl disabled:opacity-70">
              <BrandIcon name="whatsapp" className="size-6" />{busy ? t.sending : button}
            </button>
            {note ? <p className="mt-4 text-center leading-relaxed text-slate">{note}</p> : null}
          </>
        ) : (
          <button type="submit" className="btn btn-primary mt-9 w-full !min-h-14 !text-lg">{t.next}<ArrowLeft className="size-5" aria-hidden="true" /></button>
        )}
      </form>
    </div>
  );
}
