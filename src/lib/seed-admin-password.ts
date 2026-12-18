/**
 * Seed/admin passwords come only from App Secrets / env.
 * Never derive from DATABASE_URL (a DB leak must not unlock admin).
 */
import { randomBytes } from "node:crypto";

export const SEED_ADMIN_EMAIL = "admin@abolila-store.com";
export const SEED_STAFF_EMAIL = "staff@abolila.com";

const MIN_LEN = 12;

function requireEnvPassword(name: string): string {
  const fromEnv = process.env[name]?.trim() ?? "";
  if (fromEnv.length >= MIN_LEN) return fromEnv;
  throw new Error(
    `${name} must be set to at least ${MIN_LEN} characters (no DATABASE_URL-derived fallback)`,
  );
}

/** Primary admin password for seed + local automated tests. */
export function getSeedAdminPassword(): string {
  return requireEnvPassword("SEED_ADMIN_PASSWORD");
}

/**
 * Staff / demo-customer password for RBAC smoke + seed-demo.
 * Prefers SEED_STAFF_PASSWORD, then SEED_ADMIN_PASSWORD.
 * If neither is available (common on publish builds where App Secrets are
 * runtime-only), returns an ephemeral random string — never DATABASE_URL-derived.
 */
export function getSeedStaffPassword(): string {
  const fromEnv = process.env.SEED_STAFF_PASSWORD?.trim() ?? "";
  if (fromEnv.length >= MIN_LEN) return fromEnv;
  const admin = process.env.SEED_ADMIN_PASSWORD?.trim() ?? "";
  if (admin.length >= MIN_LEN) return admin;
  return randomBytes(24).toString("hex");
}
