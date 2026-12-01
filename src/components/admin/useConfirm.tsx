"use client";
// One native <dialog> for every confirmation on the screen (delete, replace, remove, leave a tab with changes).
// showModal() traps focus and Esc closes it (= cancel); focus returns to the button that asked.
import { type ReactNode, useCallback, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import type { ConfirmOptions, ConfirmResult } from "./Fields";

export function useConfirm(): [ReactNode, (options: ConfirmOptions) => Promise<ConfirmResult>] {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((value: ConfirmResult) => void) | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);

  const ask = useCallback((next: ConfirmOptions) => {
    resolver.current?.(false);
    opener.current = document.activeElement as HTMLElement | null;
    setOptions(next);
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    // showModal() focuses the first button (the confirm); a destructive confirm starts on the safe button (E4-R1, a11y F3).
    if (next.danger) cancel.current?.focus();
    return new Promise<ConfirmResult>((resolve) => { resolver.current = resolve; });
  }, []);

  const finish = (value: ConfirmResult) => {
    resolver.current?.(value);
    resolver.current = null;
    if (dialog.current?.open) dialog.current.close();
  };

  const element = (
    <dialog
      ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={options?.text ? `${id}-text` : undefined}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-panel bg-white p-l text-mist shadow-(--cube-shadow) backdrop:bg-mist/40"
      onClose={() => { finish(false); if (opener.current?.isConnected) opener.current.focus(); }}
    >
      <h2 id={`${id}-title`} className="text-h3 font-extrabold">{options?.title}</h2>
      {options?.text && <p id={`${id}-text`} className="mt-xs text-body">{options.text}</p>}
      <div className="mt-m flex flex-wrap gap-s">
        <button
          type="button" className={options?.danger ? buttonClass("outline", "border-danger text-danger", "compact") : buttonClass("primary", undefined, "compact")}
          onClick={() => finish(true)}
        >
          {options?.confirm}
        </button>
        {options?.other && <button type="button" className={buttonClass("outline", undefined, "compact")} onClick={() => finish("other")}>{options.other}</button>}
        <button ref={cancel} type="button" className={buttonClass("outline", undefined, "compact")} onClick={() => finish(false)}>{options?.cancel ?? "ביטול"}</button>
      </div>
    </dialog>
  );
  return [element, ask];
}
