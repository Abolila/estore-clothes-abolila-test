/**
 * Resolve seed/admin passwords without embedding well-known credentials in source.
 * Prefer SEED_ADMIN_PASSWORD / SEED_STAFF_PASSWORD env (App Secrets on publish).
 * Never derive from DATABASE_URL.
 */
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

/** Limited staff password for RBAC smoke tests. Falls back to admin secret if unset. */
export function getSeedStaffPassword() {
  const fromEnv = process.env.SEED_STAFF_PASSWORD?.trim() ?? "";
  if (fromEnv.length >= MIN_LEN) return fromEnv;
  return getSeedAdminPassword();
}
