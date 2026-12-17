/**
 * Minimal demo catalog for local dev / Codespaces (matches current Prisma schema).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const men = await prisma.category.upsert({
    where: { slug: "men" },
    update: {},
    create: {
      slug: "men",
      translations: {
        create: [
          { locale: "en", name: "Men" },
          { locale: "ar", name: "رجال" },
          { locale: "he", name: "גברים" },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { slug: "demo-shirt" },
    update: { status: "ACTIVE" },
    create: {
      slug: "demo-shirt",
      price: 99,
      status: "ACTIVE",
      categoryId: men.id,
      featured: true,
      outfitSlot: "top",
      gender: "men",
      translations: {
        create: [
          {
            locale: "en",
            name: "Demo Shirt",
            description: "Cotton shirt for AboLila demos.",
          },
          {
            locale: "ar",
            name: "قميص تجريبي",
            description: "قميص قطني لعرض متجر أبوليلى.",
          },
          {
            locale: "he",
            name: "חולצת דמו",
            description: "חולצת כותנה להדגמת חנות אבוליילי.",
          },
        ],
      },
      variants: {
        create: [
          {
            sku: "DEMO-SHIRT-M",
            size: "M",
            color: "Black",
            stock: 25,
            images: [],
          },
        ],
      },
    },
  });

  console.log("✓ Demo category + product ready (demo-shirt)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());