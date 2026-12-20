/**
 * Local check: rewrite only the admin hash from SEED_ADMIN_PASSWORD.
 * Prints success/failure only. Never prints password values.
 */
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { SEED_ADMIN_EMAIL } from "../src/lib/seed-admin-password";
import { syncAdminPasswordFromSecret } from "../src/lib/sync-admin-password";

const prisma = new PrismaClient();

function secret(): string {
  return randomBytes(18).toString("base64url");
}

async function main() {
  const oldPassword = secret();
  const newPassword = secret();
  const customerEmail = `customer-${randomBytes(4).toString("hex")}@example.test`;
  const customerPassword = secret();

  const oldHash = await bcrypt.hash(oldPassword, 12);
  const customerHash = await bcrypt.hash(customerPassword, 12);

  await prisma.user.upsert({
    where: { email: SEED_ADMIN_EMAIL },
    update: { password: oldHash, role: "ADMIN", name: "AboLila Admin" },
    create: {
      email: SEED_ADMIN_EMAIL,
      password: oldHash,
      role: "ADMIN",
      name: "AboLila Admin",
    },
  });

  await prisma.user.upsert({
    where: { email: customerEmail },
    update: { password: customerHash, role: "CUSTOMER", name: "Sync Test Customer" },
    create: {
      email: customerEmail,
      password: customerHash,
      role: "CUSTOMER",
      name: "Sync Test Customer",
    },
  });

  const productCountBefore = await prisma.product.count();
  const orderCountBefore = await prisma.order.count();
  const adminBefore = await prisma.user.findUniqueOrThrow({
    where: { email: SEED_ADMIN_EMAIL },
  });

  delete process.env.SEED_ADMIN_PASSWORD;
  const skipped = await syncAdminPasswordFromSecret();
  if (skipped !== "skipped") {
    throw new Error(`expected skipped, got ${skipped}`);
  }

  process.env.SEED_ADMIN_PASSWORD = newPassword;
  const updated = await syncAdminPasswordFromSecret();
  if (updated !== "updated") {
    throw new Error(`expected updated, got ${updated}`);
  }

  const adminAfter = await prisma.user.findUniqueOrThrow({
    where: { email: SEED_ADMIN_EMAIL },
  });
  if (adminAfter.email !== SEED_ADMIN_EMAIL) {
    throw new Error("admin email changed");
  }
  if (adminAfter.role !== "ADMIN" || adminAfter.name !== adminBefore.name) {
    throw new Error("admin identity fields changed");
  }
  if (!(await bcrypt.compare(newPassword, adminAfter.password))) {
    throw new Error("admin hash does not match new secret");
  }
  if (await bcrypt.compare(oldPassword, adminAfter.password)) {
    throw new Error("old admin password still matches");
  }

  const customerAfter = await prisma.user.findUniqueOrThrow({
    where: { email: customerEmail },
  });
  if (customerAfter.password !== customerHash) {
    throw new Error("non-admin password hash changed");
  }

  const unchanged = await syncAdminPasswordFromSecret();
  if (unchanged !== "unchanged") {
    throw new Error(`expected unchanged, got ${unchanged}`);
  }

  const changedPassword = secret();
  const changedHash = await bcrypt.hash(changedPassword, 12);
  await prisma.user.update({
    where: { email: SEED_ADMIN_EMAIL },
    data: { password: changedHash },
  });
  const kept = await syncAdminPasswordFromSecret();
  if (kept !== "unchanged") {
    throw new Error(`expected changed password to stay, got ${kept}`);
  }
  const adminKept = await prisma.user.findUniqueOrThrow({
    where: { email: SEED_ADMIN_EMAIL },
  });
  if (!(await bcrypt.compare(changedPassword, adminKept.password))) {
    throw new Error("admin-changed password was rewritten");
  }
  if (await bcrypt.compare(newPassword, adminKept.password)) {
    throw new Error("seed secret replaced the admin-changed password");
  }

  const rotated = secret();
  process.env.SEED_ADMIN_PASSWORD = rotated;
  const rotatedResult = await syncAdminPasswordFromSecret();
  if (rotatedResult !== "updated") {
    throw new Error(`expected rotated secret to update, got ${rotatedResult}`);
  }
  const adminRotated = await prisma.user.findUniqueOrThrow({
    where: { email: SEED_ADMIN_EMAIL },
  });
  if (!(await bcrypt.compare(rotated, adminRotated.password))) {
    throw new Error("rotated secret did not update the admin hash");
  }

  const productCountAfter = await prisma.product.count();
  const orderCountAfter = await prisma.order.count();
  if (productCountAfter !== productCountBefore || orderCountAfter !== orderCountBefore) {
    throw new Error("catalog or orders changed");
  }

  await prisma.user.delete({ where: { email: customerEmail } });
  console.log("admin password sync unit: success");
}

main()
  .catch((err) => {
    console.error(
      "admin password sync unit: failure",
      String(err instanceof Error ? err.message : err).slice(0, 200),
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
