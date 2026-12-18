/**
 * Grok Build publish: apply schema when DATABASE_URL is set.
 * Seeds demo catalog when the products table is empty (or ALLOW_DEMO_SEED=true),
 * so a fresh hosted Postgres is not an empty shell with no data.
 */
import { execSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const url = process.env.DATABASE_URL?.trim() ?? "";
if (url === "") {
  console.log("publish-db-setup: nothing to do (DATABASE_URL unset)");
  process.exit(0);
}

console.log("publish-db-setup: prisma db push");
execSync("npx prisma db push --skip-generate --accept-data-loss", {
  stdio: "inherit",
});

const forceSeed = process.env.ALLOW_DEMO_SEED === "true";
let needsSeed = forceSeed;

if (!forceSeed) {
  // Must live inside the project so pnpm can resolve @prisma/client.
  const tmp = join(process.cwd(), `.abolila-count-${process.pid}.mjs`);
  writeFileSync(
    tmp,
    `
import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const c = await p.product.count();
  process.stdout.write(String(c));
} finally {
  await p.$disconnect();
}
`,
  );
  try {
    const count = execSync(`node ${tmp}`, {
      encoding: "utf8",
      env: process.env,
      cwd: process.cwd(),
    }).trim();
    const n = Number(count);
    // Seed when empty OR still on the old tiny demo catalog (< 100).
    const MIN_CATALOG = 100;
    if (!Number.isFinite(n) || n < MIN_CATALOG) {
      needsSeed = true;
      console.log(
        `publish-db-setup: products count=${count || "0"} (< ${MIN_CATALOG}) — seeding demo catalog`,
      );
    } else {
      console.log(`publish-db-setup: products count=${n} — skip seed`);
    }
  } catch (err) {
    needsSeed = true;
    console.log(
      "publish-db-setup: could not count products — seeding demo catalog",
      String(err?.message || err).slice(0, 200),
    );
  } finally {
    try {
      unlinkSync(tmp);
    } catch {
      /* ignore */
    }
  }
}

if (needsSeed) {
  console.log("publish-db-setup: running prisma db seed (ALLOW_DEMO_SEED=true)");
  execSync("npx prisma db seed", {
    stdio: "inherit",
    env: { ...process.env, ALLOW_DEMO_SEED: "true" },
  });
} else {
  console.log(
    "publish-db-setup: skipped full prisma db seed (catalog already present; set ALLOW_DEMO_SEED=true to force wipe)",
  );
}

// Always refresh idempotent demo overlay (real product photos, outfit slots, lookbook).
// Does not wipe orders — upserts catalog images/tags only.
try {
  console.log("publish-db-setup: refreshing demo catalog images via db:seed:demo");
  execSync("pnpm db:seed:demo", {
    stdio: "inherit",
    env: { ...process.env, ALLOW_DEMO_SEED: "true" },
  });
} catch (err) {
  console.warn(
    "publish-db-setup: db:seed:demo failed (non-fatal if seed.ts already filled catalog)",
    String(err?.message || err).slice(0, 200),
  );
}

console.log("publish-db-setup: done");
