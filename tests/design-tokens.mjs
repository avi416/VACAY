// The design tokens: the internal source of truth (.claude/org/design, never published) when present, else the
// published copy in docs/. tokens-sync.test.mjs keeps the two identical.
import { existsSync } from "node:fs";

export const INTERNAL_TOKENS = ".claude/org/design/tokens.json";
export const PUBLIC_TOKENS = "docs/design-tokens.json";
export const TOKENS_PATH = existsSync(INTERNAL_TOKENS) ? INTERNAL_TOKENS : PUBLIC_TOKENS;
