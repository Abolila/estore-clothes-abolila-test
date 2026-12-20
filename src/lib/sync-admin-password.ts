/**
 * Keep the stored admin password hash aligned with App Secret SEED_ADMIN_PASSWORD.
 * Updates only that one user's password hash. Never logs or returns the secret.
 */
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { SEED_ADMIN_EMAIL } from "./seed-admin-password";

const MIN_LEN = 12;
const SALT_ROUNDS = 12;

export type AdminPasswordSyncResult =
  | "skipped"
  | "unchanged"
  | "updated"
  | "missing-admin";

function readAdminSecret(): string {
  return process.env.SEED_ADMIN_PASSWORD?.trim() ?? "";
}

/**
 * When SEED_ADMIN_PASSWORD is set (>= 12 chars), rewrite only the admin user's
 * bcrypt hash if it does not already match. Does not change email, role, or name.
 * Does not create a user. Skips when the secret is unset (typical on this VM).
 */
export async function syncAdminPasswordFromSecret(): Promise<AdminPasswordSyncResult> {
  const secret = readAdminSecret();
  if (secret.length < MIN_LEN) return "skipped";

  const user = await prisma.user.findUnique({
    where: { email: SEED_ADMIN_EMAIL },
    select: { id: true, role: true, password: true },
  });

  if (!user || user.role !== "ADMIN") return "missing-admin";

  const matches = await bcrypt.compare(secret, user.password);
  if (matches) return "unchanged";

  const password = await bcrypt.hash(secret, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: user.id },
    data: { password },
  });
  return "updated";
}
