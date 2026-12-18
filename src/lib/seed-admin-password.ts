/**
 * Seed/admin passwords come only from App Secrets / env.
 * Never derive from DATABASE_URL (a DB leak must not unlock admin).
 */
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

/** Limited staff password for RBAC smoke tests. Falls back to admin secret if unset. */
export function getSeedStaffPassword(): string {
  const fromEnv = process.env.SEED_STAFF_PASSWORD?.trim() ?? "";
  if (fromEnv.length >= MIN_LEN) return fromEnv;
  return getSeedAdminPassword();
}
