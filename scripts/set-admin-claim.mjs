#!/usr/bin/env node
// Sets the custom claim admin:true for one user (architecture-E4 §6, baseline SES-01).
// Emulator: FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node scripts/set-admin-claim.mjs admin@example.com
// Real project (OWNER ONLY): node scripts/set-admin-claim.mjs admin@example.com --project <id> --confirm
//   with FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY, or GOOGLE_APPLICATION_CREDENTIALS, in the environment.
import process from "node:process";
import { pathToFileURL } from "node:url";

const USAGE = "usage: node scripts/set-admin-claim.mjs <email> [--project <id> --confirm]";
const EMAIL = /^[^\s@]+@[^\s@]+$/;

/** Exported for the test: decides the target before any SDK is loaded. */
export function parseArgs(argv, env) {
  const args = [...argv];
  const projectAt = args.indexOf("--project");
  const project = projectAt >= 0 ? args.splice(projectAt, 2)[1] : undefined;
  const confirmAt = args.indexOf("--confirm");
  const confirm = confirmAt >= 0 && Boolean(args.splice(confirmAt, 1));
  const [email, ...rest] = args;
  if (!email || rest.length || !EMAIL.test(email) || (projectAt >= 0 && !project)) return { error: USAGE };
  const emulator = env.FIREBASE_AUTH_EMULATOR_HOST;
  if (emulator) return { email, emulator, projectId: project ?? env.FIREBASE_PROJECT_ID ?? "demo-vacay" };
  if (!project || !confirm) {
    return { error: `No FIREBASE_AUTH_EMULATOR_HOST. A real project needs --project <id> --confirm (owner-only action).\n${USAGE}` };
  }
  return { email, projectId: project, real: true };
}

async function main() {
  const target = parseArgs(process.argv.slice(2), process.env);
  if (target.error) {
    console.error(target.error);
    process.exit(2);
  }
  if (target.real) console.warn(`OWNER-ONLY ACTION: setting admin:true on the REAL Firebase project "${target.projectId}".`);
  else console.log(`Auth emulator at ${target.emulator}, project "${target.projectId}".`);

  const { applicationDefault, cert, initializeApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: key } = process.env;
  const options = !target.real
    ? { projectId: target.projectId }
    : { projectId: target.projectId, credential: clientEmail && key
      ? cert({ projectId: target.projectId, clientEmail, privateKey: key.replace(/\\n/g, "\n") })
      : applicationDefault() };
  const auth = getAuth(initializeApp(options, "set-admin-claim"));
  const user = await auth.getUserByEmail(target.email);
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true });
  // Existing sessions must sign in again to carry the new claim.
  await auth.revokeRefreshTokens(user.uid);
  console.log(`admin:true set for ${target.email} (uid ${user.uid}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    // Code only: never the full error object, which can carry request details.
    console.error(`failed: ${error?.code ?? error?.message ?? "unexpected"}`);
    process.exit(1);
  });
}
