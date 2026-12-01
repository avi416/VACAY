import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Checklist items 22 and 47: these jsx-a11y rules are the signal (plugin ships with eslint-config-next).
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"], // same scope as eslint-config-next, where the plugin is registered
    rules: {
      "jsx-a11y/label-has-associated-control": "error",
      "jsx-a11y/click-events-have-key-events": "error",
      "jsx-a11y/no-static-element-interactions": "error",
      "jsx-a11y/no-noninteractive-element-interactions": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Agent worktrees and org files: full copies of the repo, never lint them from the root.
    ".claude/**",
  ]),
]);

export default eslintConfig;
