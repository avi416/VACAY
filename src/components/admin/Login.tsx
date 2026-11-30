"use client";

import Image from "next/image";
import { useState } from "react";

type Mode = "firebase" | "local" | "none";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function Login({ mode }: { mode: Mode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = mode === "local" || (mode === "firebase" && Boolean(config.apiKey && config.authDomain));

  async function openSession(body: object) {
    const response = await fetch("/api/admin/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (response.ok) { window.location.reload(); return; }
    setError(response.status === 403 ? "לחשבון הזה אין הרשאה לניהול האתר." : "ההתחברות נכשלה. נסו שוב.");
  }

  async function signIn() {
    setBusy(true); setError("");
    try {
      if (mode === "local") { await openSession({}); return; }
      const [{ getApps, initializeApp }, { getAuth, GoogleAuthProvider, signInWithPopup, signOut }] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
      const auth = getAuth(getApps()[0] ?? initializeApp(config));
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const { user } = await signInWithPopup(auth, provider);
      await openSession({ idToken: await user.getIdToken(true) });
      // The server session cookie is the only session; nothing stays signed in inside the browser.
      await signOut(auth);
    } catch (reason) {
      const code = (reason as { code?: string }).code ?? "";
      if (!/popup-closed|cancelled-popup/.test(code)) setError("ההתחברות נכשלה. נסו שוב.");
    } finally { setBusy(false); }
  }

  return (
    <main className="metal grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-8 text-center text-ink shadow-card sm:p-10">
        <div className="relative mx-auto h-14 w-52"><Image src="/brand/logo-vacay.png" alt="VACAY" fill sizes="208px" priority className="object-contain" /></div>
        <h1 className="mt-6 font-sans text-3xl font-extrabold text-navy-800">ניהול האתר</h1>
        {ready ? (
          <>
            <p className="mt-2 text-lg text-slate">{mode === "local" ? "מצב פיתוח מקומי. אין צורך בסיסמה." : "הכניסה עם חשבון Google שקיבל הרשאה."}</p>
            <button type="button" onClick={signIn} disabled={busy} className="btn btn-navy mt-7 w-full disabled:opacity-60">{busy ? "מתחבר…" : mode === "local" ? "כניסה לניהול" : "כניסה עם Google"}</button>
          </>
        ) : (
          <p className="mt-4 rounded-2xl bg-amber-100 p-4 text-right text-amber-900">הניהול עדיין לא מחובר ל־Firebase. צריך להגדיר את משתני הסביבה לפי הקובץ README, ואז לפרוס מחדש.</p>
        )}
        {error ? <p role="alert" className="mt-4 font-semibold text-red-700">{error}</p> : null}
      </div>
    </main>
  );
}
