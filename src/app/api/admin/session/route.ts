import { NextResponse, type NextRequest } from "next/server";
import { DEV_SESSION, SESSION_COOKIE, SESSION_DAYS, isAllowed } from "@/lib/auth";
import { adminApp } from "@/lib/store/firebase-admin";
import { storeMode } from "@/lib/store/mode";

const maxAge = SESSION_DAYS * 24 * 60 * 60;

/** Browsers send Origin on POST and DELETE; a request from another site is refused. */
function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try { return Boolean(origin && host && new URL(origin).host === host); } catch { return false; }
}

function withSession(value: string) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge });
  return response;
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (storeMode === "local") return withSession(DEV_SESSION);
  if (storeMode !== "firestore") return NextResponse.json({ error: "not-configured" }, { status: 503 });
  try {
    const { idToken } = (await request.json()) as { idToken?: unknown };
    if (typeof idToken !== "string" || idToken.length > 5000) return NextResponse.json({ error: "bad-request" }, { status: 400 });
    const { getAuth } = await import("firebase-admin/auth");
    const auth = getAuth(adminApp());
    const token = await auth.verifyIdToken(idToken, true);
    // Only a fresh sign-in may open a session, so a stolen old token is not enough.
    if (Date.now() / 1000 - token.auth_time > 5 * 60) return NextResponse.json({ error: "stale" }, { status: 401 });
    if (!isAllowed(token.email, token.email_verified)) return NextResponse.json({ error: "not-allowed" }, { status: 403 });
    return withSession(await auth.createSessionCookie(idToken, { expiresIn: maxAge * 1000 }));
  } catch (error) {
    // The reason goes to the server log only (Vercel > Logs): a wrong setting shows up there, not to the visitor.
    console.error("Admin sign-in failed:", (error as { code?: string }).code ?? "", error instanceof Error ? error.message : String(error));
    return NextResponse.json({ error: "invalid" }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
