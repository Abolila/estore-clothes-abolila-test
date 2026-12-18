import { createHash, randomBytes } from "node:crypto";

const INSECURE_JWT_VALUES = new Set([
  "your-secret-key-change-in-production",
  "your-super-secret-jwt-key-change-in-production",
  "generate_another_32_char_secret_here",
  "your_generated_jwt_secret_here",
]);

const DEV_FALLBACK = "dev-only-local-jwt-not-for-production";

let cachedSecret: string | null = null;

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Resolve JWT signing secret.
 * - Prefer a strong JWT_SECRET env when set.
 * - Reject weak/placeholder env values in production.
 * - When unset (typical Grok Build publish), derive a stable secret from
 *   DATABASE_URL so sessions survive restarts without asking the user for a
 *   JWT secret. Falls back to a process-local random secret only if neither
 *   env is available.
 */
export function getJwtSecret(): string {
  if (cachedSecret) return cachedSecret;

  const secret = process.env.JWT_SECRET?.trim() ?? "";

  if (secret) {
    if (
      isProductionRuntime() &&
      (secret.length < 32 || INSECURE_JWT_VALUES.has(secret))
    ) {
      throw new Error(
        "JWT_SECRET must be a unique value of at least 32 characters in production",
      );
    }
    cachedSecret = secret;
    return cachedSecret;
  }

  if (!isProductionRuntime()) {
    cachedSecret = DEV_FALLBACK;
    return cachedSecret;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
  if (databaseUrl) {
    cachedSecret = createHash("sha256")
      .update(`abolila-jwt-v1:${databaseUrl}`)
      .digest("hex");
    return cachedSecret;
  }

  // Last resort for production without DATABASE_URL (should be rare).
  cachedSecret = randomBytes(32).toString("hex");
  return cachedSecret;
}
