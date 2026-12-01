// P-D9: starts the server-side Google sign-in (src/lib/admin/google.ts). Opened in a popup by the login page, or as
// a full-page link when the popup is blocked or JS is off.
import { authPage, startGoogleSignIn } from "@/lib/admin/google";
import "@/lib/firebase/auth"; // E4-D5: registers the Firebase Auth adapter when configured

export function GET(request: Request): Response {
  const start = startGoogleSignIn(request.headers);
  if ("error" in start) return authPage({ ok: false, error: start.error }, { clearState: false });
  return new Response(null, {
    status: 302,
    headers: { Location: start.location, "Set-Cookie": start.cookie, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}
