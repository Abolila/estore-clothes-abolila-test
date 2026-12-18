/**
 * On Grok Build publish, DATABASE_URL is set for the production build.
 * Apply schema and seed demo catalog when a database URL is present.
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

console.log("publish-db-setup: seed if empty catalog");
execSync("node scripts/seed-if-empty.mjs", { stdio: "inherit" });

console.log("publish-db-setup: done");