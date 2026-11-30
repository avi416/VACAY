"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { saveLead } from "@/app/(site)/contact/actions";
import { BrandIcon } from "@/components/ui/Icon";
import { emptyLead, leadMessage, validateLead, type LeadErrors, type LeadValues } from "@/lib/lead";
import { trackMetaLead } from "@/lib/meta-pixel";

type Props = { tripTypes: string[]; button: string; note: string; whatsappNumber: string; brand: string };

const inputClass = "mt-1 block w-full rounded-none border-0 border-b border-navy-800/35 bg-transparent px-0 py-3 text-2xl text-navy-800 placeholder:text-lg placeholder:text-slate/55 transition-colors focus:border-teal-600 focus:outline-none focus:ring-0 aria-[invalid=true]:border-red-600";

export function ContactForm({ tripTypes, button, note, whatsappNumber, brand }: Props) {
  const id = useId();
  const [values, setValues] = useState<LeadValues>({ ...emptyLead, tripType: tripTypes[0] ?? "" });
  const [errors, setErrors] = useState<LeadErrors>({});
  const [trap, setTrap] = useState("");
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A link such as /contact?topic=מלונות arrives with the subject already filled in.
    const query = new URLSearchParams(window.location.search);
    const topic = query.get("topic")?.trim().slice(0, 160) ?? "";
    const dates = query.get("dates")?.trim().slice(0, 120) ?? "";
    const travelers = (query.get("travelers") ?? "").replace(/[^0-9]/g, "").slice(0, 3);
    if (!topic && !dates && !travelers) return;
    const type = tripTypes.find((option) => topic.startsWith(option));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues((current) => ({ ...current, dates, travelers, tripType: type ?? current.tripType, destination: type === topic ? "" : topic.replace(/^קרוז: /, "") }));
  }, [tripTypes]);

  const set = <K extends keyof LeadValues>(key: K, value: LeadValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const result = validateLead(values);
    if (!result.data) {
      setErrors(result.errors);
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(leadMessage(result.data, brand))}`;
    // Open WhatsApp inside the click itself; browsers block windows opened after a wait.
    const opened = whatsappNumber ? window.open(url, "_blank") : null;
    if (opened) opened.opener = null;
    setBusy(true);
    try { await saveLead(result.data, trap); } catch { /* WhatsApp is the main channel; saving is a bonus. */ }
    trackMetaLead();
    setBusy(false);
    setSent(url);
    requestAnimationFrame(() => done.current?.focus());
    if (whatsappNumber && !opened) window.location.assign(url);
  }

  if (sent) {
    return (
      <div ref={done} tabIndex={-1} role="status" className="border-t-2 border-navy-800 py-12 text-center outline-none">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#128c4b] text-white"><BrandIcon name="whatsapp" className="size-9" /></span>
        <h2 className="mt-6 text-4xl font-medium text-navy-800">הפרטים מוכנים</h2>
        <p className="mx-auto mt-3 max-w-md text-xl leading-relaxed text-slate">ההודעה נפתחה בוואטסאפ. נשאר רק ללחוץ שם על ״שליחה״, ונחזור אליכם בהקדם.</p>
        {whatsappNumber ? <a href={sent} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-8"><BrandIcon name="whatsapp" className="size-5" />לא נפתח? לחצו כאן</a> : null}
        <div><button type="button" onClick={() => { setSent(""); setValues({ ...emptyLead, tripType: tripTypes[0] ?? "" }); }} className="mt-5 inline-block py-2 font-semibold text-teal-700 underline underline-offset-4">מילוי פנייה נוספת</button></div>
      </div>
    );
  }

  const failed = Object.entries(errors).filter(([, message]) => message) as [keyof LeadValues, string][];
  const field = (key: keyof LeadValues) => ({
    id: `${id}-${key}`, name: key, "aria-invalid": Boolean(errors[key]), "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
  });
  const error = (key: keyof LeadValues) => errors[key] ? <p id={`${id}-${key}-error`} className="mt-1.5 font-semibold text-red-700">{errors[key]}</p> : null;
  const label = "block text-sm font-semibold tracking-wide text-teal-700";
  const step = (number: string, title: string) => (
    <div className="flex items-baseline gap-4 border-t-2 border-navy-800 pt-5 sm:col-span-2">
      <span className="text-sm font-semibold tabular-nums text-teal-700">{number}</span>
      <h3 className="font-display text-3xl text-navy-800 sm:text-4xl">{title}</h3>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="relative">
      {failed.length ? (
        <div ref={summary} tabIndex={-1} role="alert" className="mb-6 rounded-md border border-red-600/40 bg-red-50 p-4 text-red-800 outline-none">
          <p className="font-bold">כדי להמשיך צריך לתקן {failed.length === 1 ? "שדה אחד" : `${failed.length} שדות`}:</p>
          <ul className="mt-1 list-inside list-disc">{failed.map(([key, message]) => <li key={key}><a href={`#${id}-${key}`} className="underline">{message}</a></li>)}</ul>
        </div>
      ) : null}

      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {step("01", "מי אתם")}
        <div>
          <label htmlFor={`${id}-name`} className={label}>שם מלא <span aria-hidden="true" className="text-teal-600">*</span></label>
          <input {...field("name")} type="text" required autoComplete="name" value={values.name} onChange={(event) => set("name", event.target.value)} className={inputClass} />
          {error("name")}
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={label}>טלפון / וואטסאפ <span aria-hidden="true" className="text-teal-600">*</span></label>
          <input {...field("phone")} type="tel" required dir="ltr" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(event) => set("phone", event.target.value)} className={`${inputClass} text-right`} />
          {error("phone")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-email`} className={label}>דוא״ל</label>
          <input {...field("email")} type="email" dir="ltr" autoComplete="email" value={values.email} onChange={(event) => set("email", event.target.value)} className={`${inputClass} text-right`} />
          {error("email")}
        </div>

        <div className="mt-6 sm:col-span-2" />
        {step("02", "החופשה")}
        {tripTypes.length ? (
          <fieldset className="sm:col-span-2">
            <legend className={label}>מה תרצו לתכנן?</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {tripTypes.map((option) => (
                <label key={option} className="cursor-pointer">
                  <input type="radio" name="tripType" value={option} checked={values.tripType === option} onChange={() => set("tripType", option)} className="peer sr-only" />
                  <span className="inline-flex min-h-12 items-center rounded-full border border-navy-800/35 px-6 text-lg font-semibold text-navy-800 transition-colors hover:border-navy-800 peer-checked:border-navy-800 peer-checked:bg-navy-800 peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-teal-400/50">{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <div className="sm:col-span-2">
          <label htmlFor={`${id}-destination`} className={label}>יעד או סגנון מועדף</label>
          <input {...field("destination")} type="text" value={values.destination} onChange={(event) => set("destination", event.target.value)} placeholder="למשל: יוון, קרוז בים התיכון, חופשת סקי" className={inputClass} />
          {error("destination")}
        </div>
        <div className="mt-6 sm:col-span-2" />
        {step("03", "מי נוסע ומתי")}
        <div>
          <label htmlFor={`${id}-travelers`} className={label}>מספר נוסעים <span aria-hidden="true" className="text-teal-600">*</span></label>
          <input {...field("travelers")} type="text" required inputMode="numeric" value={values.travelers} onChange={(event) => set("travelers", event.target.value.replace(/[^0-9]/g, "").slice(0, 3))} className={inputClass} />
          {error("travelers")}
        </div>
        <div>
          <label htmlFor={`${id}-party`} className={label}>הרכב הנוסעים</label>
          <input {...field("party")} type="text" value={values.party} onChange={(event) => set("party", event.target.value)} placeholder="זוג, משפחה עם ילדים, חברים" className={inputClass} />
          {error("party")}
        </div>
        <div>
          <label htmlFor={`${id}-dates`} className={label}>מועד מועדף</label>
          <input {...field("dates")} type="text" value={values.dates} onChange={(event) => set("dates", event.target.value)} placeholder="למשל: אוגוסט, שבוע בפסח" className={inputClass} />
          {error("dates")}
        </div>
        <div>
          <label htmlFor={`${id}-flexible`} className={label}>גמישות בתאריכים</label>
          <select {...field("flexible")} value={values.flexible} onChange={(event) => set("flexible", event.target.value as LeadValues["flexible"])} className={inputClass}>
            <option value="">בחירה</option><option value="כן">כן</option><option value="לא">לא</option><option value="טרם החלטנו">טרם החלטנו</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-notes`} className={label}>בקשות מיוחדות</label>
          <textarea {...field("notes")} rows={4} value={values.notes} onChange={(event) => set("notes", event.target.value)} className={inputClass} />
          {error("notes")}
        </div>
      </div>

      <div aria-hidden="true" className="absolute size-px overflow-hidden opacity-0 [clip-path:inset(50%)]">
        <label>נא להשאיר ריק<input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} /></label>
      </div>

      <button type="submit" disabled={busy} className="btn btn-whatsapp mt-12 w-full !min-h-16 !text-xl disabled:opacity-70">
        <BrandIcon name="whatsapp" className="size-6" />{busy ? "רגע…" : button}
      </button>
      {note ? <p className="mt-4 text-center leading-relaxed text-slate">{note}</p> : null}
    </form>
  );
}
