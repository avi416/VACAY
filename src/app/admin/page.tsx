import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminFrame, AdminHeader } from "@/components/admin/AdminHeader";
import { AdminScreen } from "@/components/admin/AdminScreen";
import { requireAdmin } from "@/lib/admin/auth";
import "@/lib/firebase/auth"; // E4-D5: registers the Firebase Auth adapter when configured (the page checks the session itself)
import { getDraft, getRepository } from "@/lib/content";
import { readDoc } from "@/lib/content/repository";
import { CONTENT_KEYS, type ContentMap } from "@/lib/content/types";

/** The latest publish time of any key (ISO), for "פורסם לאחרונה ב־"; null when nothing was published yet. */
async function lastPublished(): Promise<string | null> {
  const repo = getRepository();
  const docs = await Promise.all(CONTENT_KEYS.map((key) => readDoc(repo, key).catch(() => null)));
  const times = docs.map((doc) => doc?.published?.updatedAt ?? "").filter(Boolean).sort();
  return times.at(-1) ?? null;
}

// Not a security boundary (architecture-E4 §5): every action checks the session again.
async function AdminData() {
  // Request-time before the session check, whose expiry check reads the clock (Next: blocking-prerender-current-time).
  await connection();
  if ((await requireAdmin({ origin: "skip" })).status !== "ok") redirect("/admin/login");
  const [views, publishedAt] = await Promise.all([Promise.all(CONTENT_KEYS.map((key) => getDraft(key))), lastPublished()]);
  const initial = Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, views[i].data])) as ContentMap;
  const unpublished = CONTENT_KEYS.filter((_, i) => views[i].hasUnpublishedChanges);
  const versions = Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, views[i].version]));
  const recovered = CONTENT_KEYS.filter((_, i) => views[i].recovered);
  // The options the server validates with (repository.ts validateOptions); public values, no secrets.
  const validate = { provider: getRepository().name, storageBucket: process.env.FIREBASE_STORAGE_BUCKET };
  return (
    <AdminScreen initial={initial} unpublished={unpublished} versions={versions} validate={validate} recovered={recovered} publishedAt={publishedAt} />
  );
}

// The header is static, so it is in the prerendered shell; cookies() inside requireAdmin makes the data request-time,
// so only the content streams inside <Suspense>.
export default function AdminPage() {
  return (
    <AdminFrame>
      <div className="min-h-dvh bg-(--cube-surface)">
        <AdminHeader />
        <div className="mx-auto flex w-full max-w-[64rem] flex-col gap-m px-(--page-gutter) pt-m pb-[calc(var(--space-3xl)+8rem)]">
          <Suspense fallback={<p role="status" className="text-body text-mist">טוענים את התוכן…</p>}>
            <AdminData />
          </Suspense>
        </div>
      </div>
    </AdminFrame>
  );
}
