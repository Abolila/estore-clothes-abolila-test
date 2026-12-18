/**
 * Resolve seed/admin passwords without embedding well-known credentials in source.
 * Prefer SEED_ADMIN_PASSWORD / SEED_STAFF_PASSWORD env (App Secrets on publish).
 * Never derive from DATABASE_URL.
 */
import { randomBytes } from "node:crypto";

export const SEED_ADMIN_EMAIL = "admin@abolila-store.com";
export const SEED_STAFF_EMAIL = "staff@abolila.com";

const MIN_LEN = 12;

function requireEnvPassword(name) {
  const fromEnv = process.env[name]?.trim() ?? "";
  if (fromEnv.length >= MIN_LEN) return fromEnv;
  throw new Error(
    `${name} must be set to at least ${MIN_LEN} characters (no DATABASE_URL-derived fallback)`,
  );
}

/** Primary admin password for seed + local automated tests. */
export function getSeedAdminPassword() {
  return requireEnvPassword("SEED_ADMIN_PASSWORD");
}

/**
 * Staff / demo-customer password. Prefers SEED_STAFF_PASSWORD, then SEED_ADMIN_PASSWORD.
 * Ephemeral random when neither is set (publish builds often lack App Secrets).
 */
export function getSeedStaffPassword() {
  const fromEnv = process.env.SEED_STAFF_PASSWORD?.trim() ?? "";
  if (fromEnv.length >= MIN_LEN) return fromEnv;
  const admin = process.env.SEED_ADMIN_PASSWORD?.trim() ?? "";
  if (admin.length >= MIN_LEN) return admin;
  return randomBytes(24).toString("hex");
}
