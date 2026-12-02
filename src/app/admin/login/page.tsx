import type { Metadata } from "next";
import { GoogleSignIn } from "@/components/admin/GoogleSignIn";
import { LoginForm } from "@/components/admin/LoginForm";
import { envAdminMode } from "@/lib/admin/env";

export const metadata: Metadata = { title: "כניסה לניהול" };

/** The dev mock only in local development (FC-02); a production build never has it (FC-03), so the prerender is Google. */
function isMock(): boolean {
  try {
    return envAdminMode(true) === "mock";
  } catch {
    return false;
  }
}

// P-D7: the parallel admin's login card (centred, logo, "ניהול האתר"). P-D9: Google only; the dev mock keeps one button.
export default function LoginPage() {
  const mock = isMock();
  return (
    <main id="content" tabIndex={-1} className="grid min-h-dvh place-items-center bg-(--cube-surface) p-(--page-gutter)">
      <section aria-labelledby="login-title" className="flex w-full max-w-[28rem] flex-col gap-m rounded-card bg-white p-l text-center shadow-(--cube-shadow)">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo; the admin is not a public page */}
        <img src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY" className="mx-auto h-12 w-auto" />
        <div>
          <h1 id="login-title" className="text-h2 font-extrabold text-mist">ניהול האתר</h1>
          <p className="mt-3xs text-lead text-muted">{mock ? "כניסת פיתוח מקומית, בלי חשבון." : "הכניסה עם חשבון Google של מנהל האתר."}</p>
        </div>
        {mock ? <LoginForm /> : <GoogleSignIn />}
      </section>
    </main>
  );
}
