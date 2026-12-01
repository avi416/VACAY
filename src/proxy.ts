import { NextResponse, type NextRequest } from "next/server";
import { adminAvailable } from "@/lib/admin/env"; // not ./mode: that one imports "server-only"
import { hostKind } from "@/lib/hosts";

// Host routing only (architecture-E4 §7, baseline HOST-01). Not a security boundary: requireAdmin() is.
// E4-R1 (EM HIGH 2): on the admin host, / and /login REDIRECT (307) to /admin and /admin/login. A rewrite kept the
// browser path at / , so usePathname() on the client disagreed with the server (public chrome + hydration mismatch).
// The Location is absolute (a relative one makes the proxy answer 500): this request's own origin, whose host was
// just matched against ADMIN_HOST, plus a fixed path and the query, so it cannot leave this origin.
const ADMIN_HEADERS: Record<string, string> = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};
const ADMIN_ROUTES: Record<string, string> = { "/": "/admin", "/login": "/admin/login" };

function withAdminHeaders(response: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(ADMIN_HEADERS)) response.headers.set(key, value);
  return response;
}

/** FC-01: with the admin disabled, the admin answers 503 without a login form. The CSP comes from next.config.ts (HDR-A2 amendment). */
function adminResponse(redirectTo?: string): NextResponse {
  if (!adminAvailable()) return withAdminHeaders(unavailable());
  return withAdminHeaders(redirectTo ? new NextResponse(null, { status: 307, headers: { Location: redirectTo } }) : NextResponse.next());
}

const unavailable = () =>
  new NextResponse("ממשק הניהול אינו זמין כרגע.\n", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
const notFound = () => new NextResponse("Not Found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });

export function proxy(request: NextRequest): NextResponse {
  const kind = hostKind(request.headers.get("host"));
  const { pathname } = request.nextUrl;
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  if (kind === "admin") {
    if (pathname === "/robots.txt") {
      return withAdminHeaders(new NextResponse("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } }));
    }
    if (isAdminPath) return adminResponse();
    const target = ADMIN_ROUTES[pathname];
    if (!target) return withAdminHeaders(notFound());
    return adminResponse(request.nextUrl.origin + target + request.nextUrl.search);
  }
  if (isAdminPath) return kind === "local" ? adminResponse() : notFound();
  return NextResponse.next();
}

export const config = {
  // Everything except build assets and public files. Server Actions are POSTs to page paths, so they stay covered.
  // robots.txt and sitemap.xml stay in: the admin host answers them itself.
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|webp|jpe?g|gif|svg|ico|avif|woff2?|css|js|map|webmanifest)$).*)"],
};
