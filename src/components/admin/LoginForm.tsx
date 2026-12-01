"use client";
// The DEV MOCK login only (P-D9, 2026-12-01): one "כניסת פיתוח" button that runs the mock login action. No email or
// password fields; production signs in with Google (GoogleSignIn.tsx).
import { useActionState, useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui/Button";
import { loginAction } from "./actions";
import type { LoginAction, LoginError } from "./contract";

const MESSAGES: Record<LoginError, string> = {
  invalid: "הכניסה נדחתה.",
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
    <form action={submit} className="flex flex-col gap-s text-start" aria-describedby={error ? `${id}-error` : undefined}>
      <p id={`${id}-error`} role="alert" className="text-body font-bold text-danger">{error}</p>
      <button type="submit" disabled={pending} className={buttonClass("primary", "w-full", "compact")}>{pending ? "נכנסים…" : "כניסת פיתוח"}</button>
    </form>
  );
}
