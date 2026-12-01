// P-D9: Google's redirect back. Answers 200 HTML (never a 302 to /admin, see src/lib/admin/google.ts) that sets the
// Strict session cookie on this same host and lets /admin/login/done.js finish in the popup or the full page.
import { authPage, finishGoogleSignIn } from "@/lib/admin/google";
import "@/lib/firebase/auth"; // E4-D5: registers the Firebase Auth adapter when configured

export async function GET(request: Request): Promise<Response> {
  return authPage(await finishGoogleSignIn(new URL(request.url), request.headers));
}
