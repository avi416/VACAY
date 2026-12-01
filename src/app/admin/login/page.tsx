import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "כניסה לניהול" };

// P-D7: the parallel admin's login card (centred, logo, "ניהול האתר"), on our email + password action.
export default function LoginPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-(--cube-surface) p-(--page-gutter)">
      <section aria-labelledby="login-title" className="flex w-full max-w-[28rem] flex-col gap-m rounded-card bg-white p-l text-center shadow-(--cube-shadow)">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo; the admin is not a public page */}
        <img src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY" className="mx-auto h-12 w-auto" />
        <div>
          <h1 id="login-title" className="text-h2 font-extrabold text-mist">ניהול האתר</h1>
          <p className="mt-3xs text-lead text-muted">הכניסה עם האימייל והסיסמה שקיבלתם.</p>
        </div>
        <LoginForm />
      </section>
    </div>
  );
}
