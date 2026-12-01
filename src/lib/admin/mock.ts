import "server-only";
// The dev admin mock (baseline FC-02, FC-04). Loaded only through import() inside the mock branch of auth.ts; the
// marker below lets CI prove that no client bundle contains it.
import { mockSecret } from "./env";
import { createSessionValue, verifySessionValue } from "./session";

export const MOCK_MARKER = "VACAY_ADMIN_MOCK_MARKER";

export const mockSession = (uid: string): string => createSessionValue(uid, mockSecret());
export const verifyMockSession = (value: string): { uid: string } | null => verifySessionValue(value, mockSecret());
