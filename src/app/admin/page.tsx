import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/AdminHeader";
import { AdminScreen } from "@/components/admin/AdminScreen";
import { requireAdmin } from "@/lib/admin/auth";
import "@/lib/firebase/auth"; // E4-D5: registers the Firebase Auth adapter when configured (the page checks the session itself)
import { getDraft, getRepository } from "@/lib/content";
import { readDoc } from "@/lib/content/repository";
import { CONTENT_KEYS, type ContentKey, type ContentMap } from "@/lib/content/types";

/** The latest publish time of each key that has one (ISO): "פורסם לאחרונה ב־" and the dashboard's "פעילות אחרונה". */
async function publishTimes(): Promise<Partial<Record<ContentKey, string>>> {
  const repo = getRepository();
  const docs = await Promise.all(CONTENT_KEYS.map((key) => readDoc(repo, key).catch(() => null)));
  return Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, docs[i]?.published?.updatedAt ?? ""]).filter(([, time]) => time));
}

// Not a security boundary (architecture-E4 §5): every action checks the session again.
async function AdminData() {
  // Request-time before the session check, whose expiry check reads the clock (Next: blocking-prerender-current-time).
  await connection();
  if ((await requireAdmin({ origin: "skip" })).status !== "ok") redirect("/admin/login");
  const [views, times] = await Promise.all([Promise.all(CONTENT_KEYS.map((key) => getDraft(key))), publishTimes()]);
  const initial = Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, views[i].data])) as ContentMap;
  const unpublished = CONTENT_KEYS.filter((_, i) => views[i].hasUnpublishedChanges);
  const versions = Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, views[i].version]));
  const recovered = CONTENT_KEYS.filter((_, i) => views[i].recovered);
  const publishedAt = Object.values(times).sort().at(-1) ?? null; // null: the site still shows the starting content
  // The options the server validates with (repository.ts validateOptions); public values, no secrets.
  const validate = { provider: getRepository().name, storageBucket: process.env.FIREBASE_STORAGE_BUCKET };
  return (
    <AdminScreen
      initial={initial} unpublished={unpublished} versions={versions} validate={validate} recovered={recovered} publishedAt={publishedAt}
      publishTimes={times}
    />
  );
}

// The shell (top bar, side menu) is static, so it is in the prerendered shell; cookies() inside requireAdmin makes the
// data request-time, so only the content streams inside <Suspense>.
export default function AdminPage() {
  return (
    <AdminShell>
      <Suspense fallback={<p role="status" className="text-body text-mist">טוענים את התוכן…</p>}>
        <AdminData />
      </Suspense>
    </AdminShell>
  );
}
