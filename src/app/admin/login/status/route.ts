// P-D9: for the login page's focus check (GoogleSignIn.tsx). 204 with a valid admin session, else 401; never a
// redirect, never a body. A GET to /admin would redirect a signed-out user to the login page instead.
import { requireAdmin } from "@/lib/admin/auth";
import "@/lib/firebase/auth"; // E4-D5: registers the Firebase Auth adapter when configured

export async function GET(): Promise<Response> {
  let signedIn = false;
  try {
    signedIn = (await requireAdmin({ origin: "skip" })).status === "ok";
  } catch {
    signedIn = false; // a bad mock flag or an outage: not signed in, and nothing leaks
  }
  return new Response(null, { status: signedIn ? 204 : 401, headers: { "Cache-Control": "private, no-store" } });
}
