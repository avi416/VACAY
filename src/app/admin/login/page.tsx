import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "כניסה לניהול" };

export default function LoginPage() {
  return (
    <section aria-labelledby="login-title" className="mx-auto flex w-full max-w-[28rem] flex-col gap-m px-(--page-gutter) pt-(--page-top) pb-2xl">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo; the admin is not a public page */}
      <img src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY" className="h-10 w-auto self-start" />
      <h1 id="login-title" className="text-h2 font-extrabold text-mist">כניסה לניהול האתר</h1>
      <LoginForm />
    </section>
  );
}
