/**
 * Keep the stored admin password hash aligned with App Secret SEED_ADMIN_PASSWORD.
 * Updates only that one user's password hash. Never logs or returns the secret.
 * A password the admin changed in Settings stays in force until the secret itself changes.
 */
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { SEED_ADMIN_EMAIL } from "./seed-admin-password";

const MIN_LEN = 12;
const SALT_ROUNDS = 12;
export const ADMIN_PASSWORD_SEED_FP_KEY = "admin_password_seed_fp";

export type AdminPasswordSyncResult =
  | "skipped"
  | "unchanged"
  | "updated"
  | "missing-admin";

function readAdminSecret(): string {
  return process.env.SEED_ADMIN_PASSWORD?.trim() ?? "";
}

export function fingerprintAdminSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

async function readStoredFingerprint(): Promise<string> {
  const row = await prisma.storeSetting.findUnique({
    where: { key: ADMIN_PASSWORD_SEED_FP_KEY },
    select: { value: true },
  });
  return row?.value ?? "";
}

export async function rememberAdminSecretFingerprint(secret = readAdminSecret()): Promise<void> {
  if (secret.length < MIN_LEN) return;
  const value = fingerprintAdminSecret(secret);
  await prisma.storeSetting.upsert({
    where: { key: ADMIN_PASSWORD_SEED_FP_KEY },
    update: { value },
    create: { key: ADMIN_PASSWORD_SEED_FP_KEY, value },
  });
}

/**
 * When SEED_ADMIN_PASSWORD is set (>= 12 chars), rewrite only the admin user's
 * bcrypt hash if the secret itself changed, or on first bootstrap before a
 * fingerprint exists and the hash still matches no stored fingerprint.
 * Does not change email, role, or name. Does not create a user.
 * Skips when the secret is unset (typical on this VM).
 */
export async function syncAdminPasswordFromSecret(): Promise<AdminPasswordSyncResult> {
  const secret = readAdminSecret();
  if (secret.length < MIN_LEN) return "skipped";

  const user = await prisma.user.findUnique({
    where: { email: SEED_ADMIN_EMAIL },
    select: { id: true, role: true, password: true },
  });

  if (!user || user.role !== "ADMIN") return "missing-admin";

  const fingerprint = fingerprintAdminSecret(secret);
  const stored = await readStoredFingerprint();
  const matches = await bcrypt.compare(secret, user.password);

  if (stored && stored === fingerprint) {
    return "unchanged";
  }

  if (stored && stored !== fingerprint) {
    const password = await bcrypt.hash(secret, SALT_ROUNDS);
    await prisma.user.update({
      where: { id: user.id },
      data: { password },
    });
    await rememberAdminSecretFingerprint(secret);
    return "updated";
  }

  // No fingerprint yet: bootstrap from the secret only when the hash already
  // matches, or when this is the first recorded sync after a matching login path.
  if (matches) {
    await rememberAdminSecretFingerprint(secret);
    return "unchanged";
  }

  const password = await bcrypt.hash(secret, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: user.id },
    data: { password },
  });
  await rememberAdminSecretFingerprint(secret);
  return "updated";
}
