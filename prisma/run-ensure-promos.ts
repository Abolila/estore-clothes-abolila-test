import { PrismaClient } from "@prisma/client";
import { ensurePromos } from "./ensure-promos";

const prisma = new PrismaClient();

async function main() {
  const counts = await ensurePromos(prisma);
  console.log(
    `ensure-promos: coupons=${counts.coupons} campaigns=${counts.campaigns} sales=${counts.saleEvents} auto=${counts.autoDiscounts}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
