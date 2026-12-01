"use client";
// The admin login (moved from feat/e2-3-admin-ui `LoginForm.tsx`; email + password for Firebase Auth, architecture-E4 §6).
import { useActionState, useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui/Button";
import { loginAction } from "./actions";
import type { LoginAction, LoginError } from "./contract";
import { fieldClass } from "./Fields";

const MESSAGES: Record<LoginError, string> = {
  invalid: "האימייל או הסיסמה שגויים.",
  rate_limited: "יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.",
  not_configured: "הניהול עדיין לא הופעל. פנו למי שמתחזק את האתר.",
  forbidden_origin: "הבקשה נדחתה. טענו את העמוד מחדש ונסו שוב.",
  unavailable: "אי אפשר להיכנס כרגע בגלל תקלה זמנית. נסו שוב בעוד כמה דקות.",
};

type State = { error: LoginError } | null | "done";

export function LoginForm({ action = loginAction }: { action?: LoginAction }) {
  const id = useId();
  const router = useRouter();
  const [state, submit, pending] = useActionState<State, FormData>(async (_previous, form) => (await action(null, form)) ?? "done", null);
  const error = state && state !== "done" ? MESSAGES[state.error] : null;

  useEffect(() => {
    if (state === "done") router.push("/admin");
  }, [state, router]);

  return (
    <form action={submit} className="flex flex-col gap-s rounded-card bg-(--cube-surface) p-m">
      <div className="flex flex-col gap-3xs">
        <label htmlFor={`${id}-email`} className="text-body font-bold text-mist">אימייל</label>
        <input
          id={`${id}-email`} name="email" type="email" autoComplete="username" required maxLength={256} dir="ltr" className={fieldClass}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      <div className="flex flex-col gap-3xs">
        <label htmlFor={`${id}-password`} className="text-body font-bold text-mist">סיסמה</label>
        <input
          id={`${id}-password`} name="password" type="password" autoComplete="current-password" required maxLength={256} dir="ltr" className={fieldClass}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      <p id={`${id}-error`} role="alert" className="text-body font-bold text-danger">{error}</p>
      <button type="submit" disabled={pending} className={buttonClass("primary", "self-start", "compact")}>{pending ? "נכנסים…" : "כניסה"}</button>
    </form>
  );
}
