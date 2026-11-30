import "server-only";
import { cookies } from "next/headers";
import { adminApp } from "@/lib/store/firebase-admin";
import { storeMode } from "@/lib/store/mode";

export const SESSION_COOKIE = "vacay_admin";
export const SESSION_DAYS = 5;
/** Local development only: `next dev` with no Firebase credentials. Never accepted in production. */
export const DEV_SESSION = "local-development";

export type Admin = { email: string };

/** Google accounts allowed into the admin, from the ADMIN_EMAILS environment variable. */
export function allowedEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
}

export function isAllowed(email: string | undefined, verified: boolean | undefined): email is string {
  return Boolean(email && verified && allowedEmails().includes(email.toLowerCase()));
}

/** The signed-in administrator, or null. Every admin page and action must call this. */
export async function getAdmin(): Promise<Admin | null> {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!session) return null;
  if (storeMode === "local") return session === DEV_SESSION ? { email: "פיתוח מקומי" } : null;
  if (storeMode !== "firestore") return null;
  try {
    const { getAuth } = await import("firebase-admin/auth");
    const token = await getAuth(adminApp()).verifySessionCookie(session, true);
    return isAllowed(token.email, token.email_verified) ? { email: token.email } : null;
  } catch { return null; }
}

export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) throw new Error("UNAUTHORIZED");
  return admin;
}
