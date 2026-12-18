/**
 * Grok Build publish: apply schema when DATABASE_URL is set.
 * Never wipes production data: no --accept-data-loss, no destructive full seed.
 * Catalog/images refresh via idempotent db:seed:demo (upserts only).
 */
import { execSync } from "node:child_process";

const url = process.env.DATABASE_URL?.trim() ?? "";
if (url === "") {
  console.log("publish-db-setup: nothing to do (DATABASE_URL unset)");
  process.exit(0);
}

console.log("publish-db-setup: prisma db push (no data-loss flag)");
execSync("npx prisma db push --skip-generate", {
  stdio: "inherit",
});

// Idempotent overlay only: upserts settings/catalog/images; does not delete orders.
try {
  console.log("publish-db-setup: refreshing catalog via db:seed:demo");
  execSync("pnpm db:seed:demo", {
    stdio: "inherit",
    env: { ...process.env, ALLOW_DEMO_SEED: "true" },
  });
} catch (err) {
  console.warn(
    "publish-db-setup: db:seed:demo failed",
    String(err?.message || err).slice(0, 200),
  );
  process.exit(1);
}

console.log("publish-db-setup: done");
