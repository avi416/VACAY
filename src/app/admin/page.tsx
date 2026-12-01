import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminFrame, AdminHeader } from "@/components/admin/AdminHeader";
import { AdminScreen } from "@/components/admin/AdminScreen";
import { requireAdmin } from "@/lib/admin/auth";
import { getDraft, getRepository } from "@/lib/content";
import { CONTENT_KEYS, type ContentMap } from "@/lib/content/types";

// Not a security boundary (architecture-E4 §5): every action checks the session again.
async function AdminData() {
  // Request-time before the session check, whose expiry check reads the clock (Next: blocking-prerender-current-time).
  await connection();
  if ((await requireAdmin({ origin: "skip" })).status !== "ok") redirect("/admin/login");
  const views = await Promise.all(CONTENT_KEYS.map((key) => getDraft(key)));
  const initial = Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, views[i].data])) as ContentMap;
  const unpublished = CONTENT_KEYS.filter((_, i) => views[i].hasUnpublishedChanges);
  const versions = Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, views[i].version]));
  // `recovered` is optional until the server branch (e4/r2-server) is merged.
  const recovered = CONTENT_KEYS.filter((_, i) => (views[i] as { recovered?: boolean }).recovered === true);
  // The options the server validates with (repository.ts validateOptions); public values, no secrets.
  const validate = { provider: getRepository().name, storageBucket: process.env.FIREBASE_STORAGE_BUCKET };
  return <AdminScreen initial={initial} unpublished={unpublished} versions={versions} validate={validate} recovered={recovered} />;
}

// The header is static, so it is in the prerendered shell; cookies() inside requireAdmin makes the data request-time,
// so only the content streams inside <Suspense>.
export default function AdminPage() {
  return (
    <AdminFrame>
      <div className="mx-auto flex w-full max-w-[72rem] flex-col gap-m px-(--page-gutter) pt-m pb-[calc(var(--space-3xl)+5rem)]">
        <AdminHeader />
        <Suspense fallback={<p role="status" className="text-body text-mist">טוענים את התוכן…</p>}>
          <AdminData />
        </Suspense>
      </div>
    </AdminFrame>
  );
}
