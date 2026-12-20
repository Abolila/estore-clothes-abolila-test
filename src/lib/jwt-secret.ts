import { randomBytes } from "node:crypto";

const INSECURE_JWT_VALUES = new Set([
  "your-secret-key-change-in-production",
  "your-super-secret-jwt-key-change-in-production",
  "generate_another_32_char_secret_here",
  "your_generated_jwt_secret_here",
]);

const DEV_FALLBACK = "dev-only-local-jwt-not-for-production";

/** Persisted signing secret. Never returned by public settings APIs. */
export const JWT_SIGNING_SECRET_KEY = "jwt_signing_secret";

let cachedSecret: string | null = null;
let loading: Promise<void> | null = null;

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

function envJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() ?? "";
}

function assertStrongSecret(secret: string): void {
  if (secret.length < 32 || INSECURE_JWT_VALUES.has(secret)) {
    throw new Error(
      "JWT_SECRET must be a unique value of at least 32 characters in production",
    );
  }
}

/**
 * Resolve JWT signing secret.
 * - Prefer a strong JWT_SECRET env when set.
 * - In production, otherwise use a secret generated once and stored in the
 *   database so sessions survive restarts on ephemeral hosts.
 */
export function getJwtSecret(): string {
  if (cachedSecret) return cachedSecret;

  const secret = envJwtSecret();
  if (secret) {
    if (isProductionRuntime()) {
      assertStrongSecret(secret);
    }
    cachedSecret = secret;
    return cachedSecret;
  }

  if (!isProductionRuntime()) {
    cachedSecret = DEV_FALLBACK;
    return cachedSecret;
  }

  throw new Error("JWT signing secret is not ready");
}

/**
 * Load or create the production signing secret before signing or verifying tokens.
 * Safe to call on every authenticated request.
 */
export async function ensureJwtSecret(): Promise<void> {
  if (cachedSecret) return;
  if (loading) {
    await loading;
    return;
  }

  loading = loadJwtSecret();
  try {
    await loading;
  } finally {
    loading = null;
  }
}

async function loadJwtSecret(): Promise<void> {
  if (cachedSecret) return;

  const secret = envJwtSecret();
  if (secret) {
    if (isProductionRuntime()) {
      assertStrongSecret(secret);
    }
    cachedSecret = secret;
    return;
  }

  if (!isProductionRuntime()) {
    cachedSecret = DEV_FALLBACK;
    return;
  }

  const { prisma } = await import("./prisma");
  const existing = await prisma.settings.findUnique({
    where: { key: JWT_SIGNING_SECRET_KEY },
  });
  if (existing?.value && existing.value.length >= 32) {
    cachedSecret = existing.value;
    return;
  }

  const generated = randomBytes(32).toString("hex");
  try {
    await prisma.settings.create({
      data: { key: JWT_SIGNING_SECRET_KEY, value: generated },
    });
    cachedSecret = generated;
  } catch {
    const stored = await prisma.settings.findUnique({
      where: { key: JWT_SIGNING_SECRET_KEY },
    });
    if (!stored?.value || stored.value.length < 32) {
      throw new Error("JWT signing secret could not be stored");
    }
    cachedSecret = stored.value;
  }
}
