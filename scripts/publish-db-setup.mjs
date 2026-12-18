/**
 * Grok Build publish: apply schema when DATABASE_URL is set.
 * Demo seed runs only when ALLOW_DEMO_SEED=true (never by default in production builds).
 */
import { execSync } from "node:child_process";

const url = process.env.DATABASE_URL?.trim() ?? "";
if (url === "") {
  console.log("publish-db-setup: nothing to do (DATABASE_URL unset)");
  process.exit(0);
}

console.log("publish-db-setup: prisma db push");
execSync("npx prisma db push --skip-generate --accept-data-loss", {
  stdio: "inherit",
});

if (process.env.ALLOW_DEMO_SEED === "true") {
  console.log("publish-db-setup: ALLOW_DEMO_SEED=true — running prisma db seed");
  execSync("npx prisma db seed", { stdio: "inherit" });
} else {
  console.log(
    "publish-db-setup: skipped prisma db seed (set ALLOW_DEMO_SEED=true only for demo environments)",
  );
}

console.log("publish-db-setup: done");