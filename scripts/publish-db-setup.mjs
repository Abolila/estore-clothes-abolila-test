/**
 * Grok Build publish: apply schema when DATABASE_URL is set.
 * Never wipes production data: no data-loss flags, no destructive full seed.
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

// Admin hash only. App Secrets may be absent at build; login also syncs at runtime.
try {
  console.log("publish-db-setup: syncing admin password hash when SEED_ADMIN_PASSWORD is set");
  execSync("pnpm exec tsx scripts/sync-admin-password.ts", {
    stdio: "inherit",
    env: { ...process.env },
  });
} catch (err) {
  console.warn(
    "publish-db-setup: admin password sync failed",
    String(err?.message || err).slice(0, 200),
  );
  process.exit(1);
}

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

// Always refresh marketing promos (upsert-only) so the homepage can show live offers
// even when the product catalog is already seeded and a full reseed is skipped.
try {
  console.log("publish-db-setup: ensuring home promos (coupons/campaigns/sales)");
  execSync("pnpm exec tsx prisma/run-ensure-promos.ts", {
    stdio: "inherit",
    env: { ...process.env, ALLOW_DEMO_SEED: "true" },
  });
} catch (err) {
  console.warn(
    "publish-db-setup: ensure-promos failed (non-fatal)",
    String(err?.message || err).slice(0, 200),
  );
}

try {
  console.log("publish-db-setup: ensuring local CLIP model + catalog embeddings");
  execSync("node scripts/ensure-visual-search-model.mjs", { stdio: "inherit" });
  execSync("pnpm visual-search:seed -- --force", {
    stdio: "inherit",
    env: { ...process.env, ALLOW_DEMO_SEED: "true" },
  });
} catch (err) {
  console.warn(
    "publish-db-setup: visual search seed failed (non-fatal)",
    String(err?.message || err).slice(0, 200),
  );
}

console.log("publish-db-setup: done");
