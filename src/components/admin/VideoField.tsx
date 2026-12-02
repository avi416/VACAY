"use client";
// The opening of the cruises page (2026-12): a photo, as before, or a short silent video that plays in a loop.
// The video needs a poster photo (shown until it loads, and instead of it for visitors who asked for less motion or to
// save data) and a short description for screen readers; both are required on publish (schema missingHeroVideo).
import { useId, useRef, useState } from "react";
import type { HeroVideo } from "@/lib/content/pages-model";
import { cn } from "@/lib/styles";
import { FieldError, smallButton, TextField, useEditor, useFieldIssues } from "./Fields";
import { ImageField } from "./ImageField";
import { getAt, issuePath, type Path } from "./model";

const MEDIA = [["image", "תמונה"], ["video", "וידאו"]] as const;

/** `path`: the hero (`cruisesPage.hero`). */
export function HeroMediaField({ path }: { path: Path }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { data, set, confirm, uploadVideo, discardUpload } = useEditor();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const media = getAt(data, [...path, "media"]) === "video" ? "video" : "image";
  const video = getAt(data, [...path, "video"]) as HeroVideo | undefined;
  const messages = [...(error ? [error] : []), ...useFieldIssues([...path, "video", "file"]), ...useFieldIssues([...path, "video"])];

  async function take(file: File) {
    if (video && !(await confirm({ title: "להחליף את הווידאו?", text: "הווידאו החדש יחליף את הנוכחי. הוא יופיע באתר אחרי \"שמירה בלי לפרסם\" ו\"פרסום באתר\".", confirm: "החלפת וידאו" }))) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    const result = await uploadVideo(file, setProgress);
    setBusy(false);
    if ("error" in result) { setError(result.error); return; }
    if (video) discardUpload(video.file);
    // The poster and the description stay: they usually fit the new cut of the same scene, and the owner can change them.
    set([...path, "video"], { ...video, ...result.video });
  }

  async function remove() {
    if (!video || !(await confirm({ title: "להסיר את הווידאו?", text: "הפתיחה תחזור להציג את התמונה. עד הפרסום באתר אפשר להחזיר אותו בכפתור \"ביטול השינויים\".", confirm: "הסרת וידאו", danger: true }))) return;
    discardUpload(video.file);
    if (video.poster) discardUpload(video.poster.src);
    set([...path, "video"], undefined);
    set([...path, "media"], "image");
  }

  return (
    <fieldset className="flex flex-col gap-s rounded-media border border-edge/40 p-s">
      <legend className="px-3xs text-body font-bold text-mist">מה מוצג ברקע הפתיחה</legend>
      <div role="radiogroup" aria-label="מה מוצג ברקע הפתיחה" className="flex flex-wrap gap-m">
        {MEDIA.map(([value, label]) => (
          <label key={value} htmlFor={`${id}-${value}`} className="flex min-h-11 items-center gap-xs text-body font-bold text-mist">
            <input id={`${id}-${value}`} type="radio" name={issuePath([...path, "media"])} className="size-5 accent-teal" checked={media === value} onChange={() => set([...path, "media"], value)} />
            {label}
          </label>
        ))}
      </div>
      {media === "video" && (
        <>
          <p id={`${id}-hint`} className="text-small text-muted">
            סרטון קצר בלי קול, שמתנגן שוב ושוב. קובץ MP4 או WebM, עד 30 שניות, עד 15MB, וברוחב של עד 1920 פיקסלים.
            התמונה שלמעלה נשארת שמורה, ואפשר לחזור אליה בכל רגע.
          </p>
          <div className="flex flex-wrap items-center gap-s">
            {video ? (
              // The admin preview: the browser controls are fine here (the public page has its own pause button).
              <video src={video.file} poster={video.poster?.src} controls muted playsInline preload="metadata" aria-label="תצוגה מקדימה של הווידאו" className="h-24 w-auto max-w-40 rounded-media bg-ink object-cover" />
            ) : <p className="text-small text-muted">אין וידאו.</p>}
            <button
              type="button" disabled={busy} aria-describedby={[`${id}-hint`, messages.length && `${id}-error`].filter(Boolean).join(" ")} onClick={() => input.current?.click()}
              className="flex min-h-24 min-w-44 flex-col items-center justify-center gap-3xs rounded-media border-2 border-dashed border-edge bg-white px-m py-s text-body font-bold text-mist hover:border-teal disabled:opacity-60"
            >
              {video ? "החלפת וידאו" : "בחירת וידאו"}
            </button>
            <input
              ref={input} type="file" accept="video/mp4,video/webm" className="sr-only" tabIndex={-1} aria-label="בחירת קובץ וידאו"
              onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void take(file); }}
            />
          </div>
          <p role="status" className="text-small text-muted">{busy ? `מעלים את הווידאו… ${Math.round(progress * 100)}%` : ""}</p>
          <FieldError id={`${id}-error`} messages={messages} />
          {video && (
            <>
              <ImageField path={[...path, "video", "poster"]} label="תמונת פוסטר (חובה לפרסום)" hint="תמונה אחת מתוך הסרטון. היא מוצגת עד שהסרטון נטען, ובמקומו למי שביקש פחות תנועה או חיסכון בנתונים." decorativeOnly />
              <TextField path={[...path, "video", "description"]} label="תיאור קצר של הווידאו (חובה לפרסום)" hint="משפט אחד על מה שרואים בסרטון, למי שלא רואה אותו." />
              <button type="button" className={cn(smallButton, "self-start")} onClick={() => void remove()}>הסרת הווידאו</button>
            </>
          )}
        </>
      )}
    </fieldset>
  );
}
