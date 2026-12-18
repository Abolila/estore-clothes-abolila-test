/**
 * Resolve seed/admin passwords without embedding well-known credentials in source.
 * Prefer SEED_ADMIN_PASSWORD / SEED_STAFF_PASSWORD env (App Secrets on publish).
 * Otherwise derive a stable secret from DATABASE_URL (not a shipped literal).
 */
import { createHash, randomBytes } from "node:crypto";

export const SEED_ADMIN_EMAIL = "admin@abolila-store.com";
export const SEED_STAFF_EMAIL = "staff@abolila.com";

function derive(namespace) {
  const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
  if (databaseUrl) {
    return createHash("sha256")
      .update(`${namespace}:${databaseUrl}`)
      .digest("hex")
      .slice(0, 32);
  }
  return randomBytes(24).toString("hex");
}

/** Primary admin password for seed + local automated tests. */
export function getSeedAdminPassword() {
  const fromEnv = process.env.SEED_ADMIN_PASSWORD?.trim() ?? "";
  if (fromEnv.length >= 12) return fromEnv;
  return derive("abolila-seed-admin-v1");
}

/** Limited staff password for RBAC smoke tests. */
export function getSeedStaffPassword() {
  const fromEnv = process.env.SEED_STAFF_PASSWORD?.trim() ?? "";
  if (fromEnv.length >= 12) return fromEnv;
  return derive("abolila-seed-staff-v1");
}
