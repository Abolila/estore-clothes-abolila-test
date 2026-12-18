/**
 * Seed demo catalog only when the database has no products (first publish boot).
 */
import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL?.trim() ?? "";
if (url === "") {
  console.log("seed-if-empty: skip (DATABASE_URL unset)");
  process.exit(0);
}

const prisma = new PrismaClient();
try {
  const count = await prisma.product.count();
  if (count > 0) {
    console.log(`seed-if-empty: skip (${count} products already)`);
    process.exit(0);
  }
  console.log("seed-if-empty: empty catalog — running prisma db seed");
  execSync("npx prisma db seed", { stdio: "inherit" });
} finally {
  await prisma.$disconnect();
}