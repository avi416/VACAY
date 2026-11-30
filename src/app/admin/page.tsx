import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApp } from "@/components/admin/AdminApp";
import { Login } from "@/components/admin/Login";
import { getAdmin } from "@/lib/auth";
import { storeMode } from "@/lib/store/mode";
import { loadEditor } from "./actions";

export const metadata: Metadata = { title: "ניהול האתר | VACAY", robots: { index: false, follow: false } };

async function Gate() {
  const admin = await getAdmin();
  if (!admin) return <Login mode={storeMode === "firestore" ? "firebase" : storeMode} />;
  return <AdminApp initial={await loadEditor()} email={admin.email} local={storeMode === "local"} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="metal grid min-h-dvh place-items-center text-xl text-white">טוען…</main>}>
      <Gate />
    </Suspense>
  );
}
