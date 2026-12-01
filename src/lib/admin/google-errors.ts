// P-D9: the only error codes the Google sign-in ever shows, shared by the server (callback page) and the login page.
// Nothing from Google or from the query string is ever shown; an unknown code shows nothing.
export const GOOGLE_ERRORS = ["cancelled", "state", "not_admin", "unavailable", "rate_limited"] as const;
export type GoogleError = (typeof GOOGLE_ERRORS)[number];

export const GOOGLE_ERROR_TEXT: Record<GoogleError, string> = {
  cancelled: "הכניסה בוטלה. אפשר לנסות שוב.",
  state: "תוקף ניסיון הכניסה פג. נסו שוב.",
  not_admin: "אין הרשאה. חשבון Google הזה אינו מורשה לנהל את האתר.",
  unavailable: "אי אפשר להיכנס כרגע בגלל תקלה זמנית. נסו שוב בעוד כמה דקות.",
  rate_limited: "יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.",
};

export const isGoogleError = (value: unknown): value is GoogleError =>
  typeof value === "string" && (GOOGLE_ERRORS as readonly string[]).includes(value);

/** The popup tells the login page how it ended (BroadcastChannel, with a localStorage "storage" event as fallback). */
export const AUTH_CHANNEL = "vacay-admin-auth";
export const SIGNED_IN = "signed-in";
