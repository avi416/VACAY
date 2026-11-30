"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CircleHelp, Search, Ship, X } from "lucide-react";
import type { SiteContent } from "@/lib/content/model";
import { contactHref } from "@/lib/links";
import { searchItems, type SearchItem } from "@/lib/search";

export const SEARCH_EVENT = "vacay:search";

/** Opens the search from anywhere on the page, optionally with words already typed. */
export function openSearch(query = "") {
  window.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: { query } }));
}

type Texts = SiteContent["ui"]["search"];

/** Full-screen on a phone, a centred panel on a desktop. Results appear while typing. */
export function SearchDialog({ items, texts }: { items: SearchItem[]; texts: Texts }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const results = useMemo(() => searchItems(items, query), [items, query]);
  const kinds: Record<SearchItem["kind"], string> = {
    type: texts.kindType, region: texts.kindRegion, cruise: texts.kindCruise, cruiseRegion: texts.kindCruiseRegion,
    service: texts.kindService, page: texts.kindPage, faq: texts.kindFaq, line: texts.kindLine,
  };

  useEffect(() => {
    const show = (event: Event) => {
      opener.current = document.activeElement as HTMLElement;
      setQuery((event as CustomEvent<{ query?: string }>).detail?.query ?? "");
      setOpen(true);
    };
    window.addEventListener(SEARCH_EVENT, show);
    return () => window.removeEventListener(SEARCH_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => input.current?.focus(), 30);
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(timer); document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); };
  }, [open]);

  function close() {
    setOpen(false);
    opener.current?.focus();
  }

  if (!open) return null;
  const typed = query.trim();

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-navy-950/70 backdrop-blur-sm sm:p-6 sm:pt-[12vh]" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div role="dialog" aria-modal="true" aria-label={texts.title} className="flex h-dvh w-full flex-col bg-white sm:h-auto sm:max-h-[76vh] sm:max-w-2xl sm:rounded-sm sm:shadow-[0_40px_90px_-30px_rgb(0_0_0/0.6)]">
        <div className="flex items-center gap-3 border-b border-navy-800/10 px-4 py-3 sm:px-6">
          <Search className="size-6 shrink-0 text-teal-600" aria-hidden="true" />
          <input ref={input} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={texts.placeholder} aria-label={texts.title}
            className="min-h-12 min-w-0 flex-1 border-0 bg-transparent text-xl text-navy-800 placeholder:text-slate/60 focus:!outline-none focus:ring-0 [&::-webkit-search-cancel-button]:appearance-none" />
          <button type="button" onClick={close} aria-label={texts.close} className="grid size-11 shrink-0 place-items-center rounded-full text-navy-800 hover:bg-foam"><X className="size-6" aria-hidden="true" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-8 pt-5 sm:px-6">
          {typed.length < 2 ? (
            <>
              {texts.popular ? <p className="text-sm font-semibold text-slate">{texts.popular}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {texts.popularTerms.map((term) => (
                  <button key={term} type="button" onClick={() => setQuery(term)} className="min-h-11 rounded-full border border-navy-800/20 px-4 font-semibold text-navy-800 hover:border-navy-800">{term}</button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p aria-live="polite" className="sr-only">{results.length}</p>
              {results.length ? (
                <ul className="grid grid-cols-1 gap-1">
                  {results.map((item) => (
                    <li key={item.href + item.title}>
                      <Link href={item.href} onClick={() => setOpen(false)} className="group flex items-center gap-4 rounded-sm p-2 hover:bg-ice">
                        <span className="relative size-16 shrink-0 overflow-hidden rounded-sm bg-foam">
                          {item.image ? <Image src={item.image} alt="" fill sizes="64px" className="object-cover" /> : <Placeholder kind={item.kind} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-gold-700">{kinds[item.kind]}</span>
                          <span className="block truncate font-display text-xl text-navy-800">{item.title}</span>
                          {item.text ? <span className="block truncate text-slate">{item.text}</span> : null}
                        </span>
                        <ArrowLeft className="size-5 shrink-0 text-navy-800/40 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-lg text-slate">{texts.noResults}</p>}
              <Link href={contactHref(typed)} onClick={() => setOpen(false)} className="btn btn-primary mt-6 w-full">{texts.offer}״{typed}״<ArrowLeft className="size-5" aria-hidden="true" /></Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Placeholder({ kind }: { kind: SearchItem["kind"] }) {
  const Glyph = kind === "faq" ? CircleHelp : kind === "line" ? Ship : Search;
  return <Glyph className="absolute inset-0 m-auto size-7 text-teal-600" strokeWidth={1.6} aria-hidden="true" />;
}

/** A button that looks like a search box: tapping it opens the search. */
export function SearchTrigger({ placeholder, button, className = "" }: { placeholder: string; button: string; className?: string }) {
  return (
    <button type="button" onClick={() => openSearch()} className={`flex w-full items-center gap-3 bg-white p-2 ps-5 text-right text-navy-800 shadow-[0_30px_70px_-30px_rgb(2_20_33/0.7)] ${className}`}>
      <Search className="size-6 shrink-0 text-teal-600" aria-hidden="true" />
      <span className="flex-1 truncate text-lg text-slate">{placeholder}</span>
      <span className="btn btn-primary !min-h-12 !px-6">{button}</span>
    </button>
  );
}

/** The small search icon in the header. `hidden` keeps its place in the bar so nothing shifts when it appears. */
export function SearchButton({ label, light, hidden = false }: { label: string; light: boolean; hidden?: boolean }) {
  return (
    <button type="button" onClick={() => openSearch()} aria-label={label}
      className={`grid size-11 place-items-center rounded-md border transition-[opacity,visibility,background-color,color] duration-300 ${hidden ? "invisible opacity-0" : "visible opacity-100"} ${light ? "border-white/50 text-white hover:bg-white/10" : "border-navy-800/25 text-navy-800 hover:bg-foam"}`}>
      <Search className="size-5" aria-hidden="true" />
    </button>
  );
}
