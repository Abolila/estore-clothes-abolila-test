/**
 * Publish/runtime helper: rewrite only the admin password hash from
 * SEED_ADMIN_PASSWORD when that secret is set. Never prints the secret.
 *
 * Run: pnpm exec tsx scripts/sync-admin-password.ts
 */
import { prisma } from "../src/lib/prisma";
import { syncAdminPasswordFromSecret } from "../src/lib/sync-admin-password";

async function main() {
  const result = await syncAdminPasswordFromSecret();
  if (result === "skipped") {
    console.log(
      "admin password sync: skipped (SEED_ADMIN_PASSWORD unset or shorter than 12 characters)",
    );
    return;
  }
  if (result === "missing-admin") {
    console.warn("admin password sync: admin user not found; hash unchanged");
    return;
  }
  console.log(`admin password sync: ${result}`);
}

main()
  .catch((err) => {
    console.error(
      "admin password sync: failed",
      String(err instanceof Error ? err.message : err).slice(0, 200),
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
