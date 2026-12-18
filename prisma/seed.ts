import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  getSeedAdminPassword,
  getSeedStaffPassword,
  SEED_ADMIN_EMAIL,
  SEED_STAFF_EMAIL,
} from '../src/lib/seed-admin-password';
import { brand, demoProducts } from '../src/config/store.config';
import { demoProductImageUrls } from '../src/config/product-photos';

const prisma = new PrismaClient();
const SALT_ROUNDS = 12;

async function hashPassword(password: string) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Seed script for AboLila store
 * 
 * Creates:
 * - 5 categories: Men, Women, Kids, Shoes, Accessories
 * - 10 sample products with variants
 * - Translations in Arabic, English, and Hebrew
 * 
 * Run with: npx prisma db seed
 */
async function main() {
  const isProd = process.env.NODE_ENV === 'production';
  const allowDemo = process.env.ALLOW_DEMO_SEED === 'true';
  if (isProd && !allowDemo) {
    console.log(
      '⏭ Skipping prisma seed in production without ALLOW_DEMO_SEED=true (no demo admins or catalog wipe).',
    );
    return;
  }

  console.log('🌱 Seeding database...');

  // Clear catalog & demo data (preserve structure for re-seed)
  await prisma.orderDiscountLine.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.couponUsage.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.productAttributeValue.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productTranslation.deleteMany();
  await prisma.product.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.autoDiscount.deleteMany();
  await prisma.saleEvent.deleteMany();
  await prisma.promotionCampaign.deleteMany();
  await prisma.discountMatrixRule.deleteMany();
  await prisma.deliveryAddressRule.deleteMany();
  await prisma.deliveryCity.deleteMany();
  await prisma.deliveryZone.deleteMany();
  await prisma.giftOption.deleteMany();
  await prisma.attributeFieldTranslation.deleteMany();
  await prisma.attributeField.deleteMany();
  await prisma.attributeTemplate.deleteMany();
  await prisma.categoryTranslation.deleteMany();
  await prisma.category.deleteMany();
  await prisma.translation.deleteMany();

  console.log('✓ Cleared existing data');

  // Create categories
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        slug: 'men',
        translations: {
          create: [
            { locale: 'en', name: 'Men'},
            { locale: 'ar', name: 'رجالي'},
            { locale: 'he', name: 'גברים'},
          ],
        },
      },
    }),
    prisma.category.create({
      data: {
        slug: 'women',
        translations: {
          create: [
            { locale: 'en', name: 'Women'},
            { locale: 'ar', name: 'نسائي'},
            { locale: 'he', name: 'נשים'},
          ],
        },
      },
    }),
    prisma.category.create({
      data: {
        slug: 'kids',
        translations: {
          create: [
            { locale: 'en', name: 'Kids'},
            { locale: 'ar', name: 'أطفال'},
            { locale: 'he', name: 'ילדים'},
          ],
        },
      },
    }),
    prisma.category.create({
      data: {
        slug: 'shoes',
        translations: {
          create: [
            { locale: 'en', name: 'Shoes'},
            { locale: 'ar', name: 'أحذية'},
            { locale: 'he', name: 'נעליים'},
          ],
        },
      },
    }),
    prisma.category.create({
      data: {
        slug: 'accessories',
        translations: {
          create: [
            { locale: 'en', name: 'Accessories'},
            { locale: 'ar', name: 'إكسسوارات'},
            { locale: 'he', name: 'אקססוריז'},
          ],
        },
      },
    }),
  ]);

  console.log('✓ Created 5 categories');

  const [menCat, womenCat, kidsCat, shoesCat, accessoriesCat] = categories;

  const apparelTemplate = await prisma.attributeTemplate.create({
    data: {
      slug: 'apparel-default',
      name: 'Apparel specifications',
      categorySlug: null,
      fields: {
        create: [
          {
            key: 'style',
            type: 'select',
            sortOrder: 0,
            options: JSON.stringify(['casual', 'formal', 'sport', 'streetwear', 'modest', 'evening']),
            translations: {
              create: [
                { locale: 'en', label: 'Style' },
                { locale: 'ar', label: 'الستايل' },
                { locale: 'he', label: 'סגנון' },
              ],
            },
          },
          {
            key: 'material',
            type: 'select',
            sortOrder: 1,
            options: JSON.stringify(['cotton', 'linen', 'denim', 'wool', 'leather', 'synthetic']),
            translations: {
              create: [
                { locale: 'en', label: 'Material' },
                { locale: 'ar', label: 'الخامة' },
                { locale: 'he', label: 'חומר' },
              ],
            },
          },
          {
            key: 'fit',
            type: 'select',
            sortOrder: 2,
            options: JSON.stringify(['slim', 'regular', 'relaxed']),
            translations: {
              create: [
                { locale: 'en', label: 'Fit' },
                { locale: 'ar', label: 'القصة' },
                { locale: 'he', label: 'גזרה' },
              ],
            },
          },
          {
            key: 'season',
            type: 'select',
            sortOrder: 3,
            options: JSON.stringify(['summer', 'winter', 'all']),
            translations: {
              create: [
                { locale: 'en', label: 'Season' },
                { locale: 'ar', label: 'الموسم' },
                { locale: 'he', label: 'עונה' },
              ],
            },
          },
          {
            key: 'care',
            type: 'text',
            sortOrder: 4,
            translations: {
              create: [
                { locale: 'en', label: 'Care' },
                { locale: 'ar', label: 'العناية' },
                { locale: 'he', label: 'טיפול' },
              ],
            },
          },
        ],
      },
    },
  });

  await prisma.attributeTemplate.create({
    data: {
      slug: 'footwear-default',
      name: 'Footwear specifications',
      categorySlug: 'shoes',
      fields: {
        create: [
          {
            key: 'upper',
            type: 'text',
            sortOrder: 0,
            translations: {
              create: [
                { locale: 'en', label: 'Upper' },
                { locale: 'ar', label: 'الجزء العلوي' },
                { locale: 'he', label: 'חלק עליון' },
              ],
            },
          },
          {
            key: 'sole',
            type: 'text',
            sortOrder: 1,
            translations: {
              create: [
                { locale: 'en', label: 'Sole' },
                { locale: 'ar', label: 'النعل' },
                { locale: 'he', label: 'סוליה' },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✓ Created attribute templates');

  // Create products from src/config/store.config.ts (demoProducts generator)
  const catBySlug: Record<string, string> = {
    men: menCat.id,
    women: womenCat.id,
    kids: kidsCat.id,
    shoes: shoesCat.id,
    accessories: accessoriesCat.id,
  };
  const skuPart = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, '');

  for (let pi = 0; pi < demoProducts.length; pi++) {
    const p = demoProducts[pi];
    const categoryId = catBySlug[p.category];
    if (!categoryId) throw new Error(`Unknown category ${p.category} for ${p.slug}`);
    const imgs = [...demoProductImageUrls(p.shape, pi)];
    const attrs: Record<string, string> = {
      style: p.style,
      material: p.material,
      fit: p.fit,
      season: p.season,
      pattern: p.pattern,
      care: 'Follow garment care label',
    };
    await prisma.product.create({
      data: {
        slug: p.slug,
        categoryId,
        price: p.price,
        comparePrice: p.comparePrice ?? null,
        status: 'ACTIVE',
        featured: !!p.featured,
        outfitSlot: p.outfitSlot ?? null,
        gender: p.gender,
        styleTags: JSON.stringify(p.styleTags),
        occasionTags: JSON.stringify(p.occasionTags),
        translations: {
          create: brand.locales.map((locale) => ({
            locale,
            name: p.name[locale],
            description: p.description[locale],
          })),
        },
        images: {
          create: imgs.map((url, index) => ({
            url,
            alt: p.name.en,
            position: index,
            sortOrder: index,
          })),
        },
        variants: {
          create: p.colors.flatMap((c) =>
            p.sizes.map((size) => ({
              size,
              color: c.name,
              colorHex: c.hex,
              stock: p.stockPerVariant,
              sku: `${skuPart(p.slug)}-${skuPart(c.name)}-${skuPart(size)}`,
              images: imgs,
            })),
          ),
        },
        attributeValues: {
          create: Object.entries(attrs).map(([fieldKey, value]) => ({ fieldKey, value })),
        },
      },
    });
  }
  console.log(`✓ Created ${demoProducts.length} products from config`);

  console.log('✓ Created products with variants and outfit metadata');

  // Admin & staff — passwords from env or DB-derived secret (never shipped literals / never logged)
  console.log('Seeding admin users...');
  const adminPasswordHash = await hashPassword(getSeedAdminPassword());
  await prisma.user.upsert({
    where: { email: SEED_ADMIN_EMAIL },
    update: {
      password: adminPasswordHash,
      name: 'AboLila Admin',
      role: 'ADMIN',
    },
    create: {
      email: SEED_ADMIN_EMAIL,
      password: adminPasswordHash,
      name: 'AboLila Admin',
      role: 'ADMIN',
    },
  });
  console.log(`✓ User ${SEED_ADMIN_EMAIL} (ADMIN)`);

  const staffPasswordHash = await hashPassword(getSeedStaffPassword());
  await prisma.user.upsert({
    where: { email: SEED_STAFF_EMAIL },
    update: {
      password: staffPasswordHash,
      name: 'Staff',
      role: 'STAFF',
    },
    create: {
      email: SEED_STAFF_EMAIL,
      password: staffPasswordHash,
      name: 'Staff',
      role: 'STAFF',
    },
  });
  console.log(`✓ User ${SEED_STAFF_EMAIL} (STAFF)`);

  console.log('Seeding delivery zones...');
  const westBank = await prisma.deliveryZone.create({
    data: {
      slug: 'west-bank',
      nameAr: 'الضفة الغربية',
      nameEn: 'West Bank',
      nameHe: 'הגדה המערבית',
      baseRate: 25,
      estimatedDays: 3,
      isActive: true,
      cities: {
        create: [
          { nameAr: 'رام الله', nameEn: 'Ramallah', nameHe: 'רמאללה', rate: 20, isActive: true },
          { nameAr: 'نابلس', nameEn: 'Nablus', nameHe: 'שכם', rate: 25, isActive: true },
        ],
      },
    },
  });
  await prisma.deliveryZone.create({
    data: {
      slug: 'jerusalem',
      nameAr: 'القدس',
      nameEn: 'Jerusalem',
      nameHe: 'ירושלים',
      baseRate: 30,
      estimatedDays: 2,
      isActive: true,
      cities: {
        create: [
          { nameAr: 'القدس', nameEn: 'Jerusalem', nameHe: 'ירושלים', rate: 30, isActive: true },
        ],
      },
    },
  });
  await prisma.deliveryZone.create({
    data: {
      slug: 'israel',
      nameAr: 'مناطق أخرى',
      nameEn: 'Other areas',
      nameHe: 'אזורים נוספים',
      baseRate: 35,
      estimatedDays: 4,
      isActive: true,
    },
  });
  await prisma.deliveryAddressRule.create({
    data: {
      zoneId: westBank.id,
      matchType: 'contains',
      matchValue: 'شارع',
      rate: 5,
      isActive: true,
    },
  });
  console.log('✓ Delivery zones, cities, and sample address rule');

  console.log('Seeding coupons & campaigns...');
  await prisma.coupon.create({
    data: {
      code: 'WELCOME10',
      description: '10% off first demo order',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 50,
      maxDiscount: 40,
      usageLimit: 500,
      status: 'ACTIVE',
      firstOrderOnly: false,
    },
  });
  await prisma.autoDiscount.create({
    data: {
      name: 'Cart over ₪200',
      description: '5% auto discount on qualifying carts',
      discountType: 'PERCENTAGE',
      discountValue: 5,
      condition: 'min_subtotal',
      conditionValue: 200,
      isActive: true,
      stackable: false,
      priority: 1,
    },
  });
  const now = new Date();
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await prisma.saleEvent.create({
    data: {
      slug: 'winter-demo',
      nameAr: 'تخفيضات الشتاء',
      nameEn: 'Winter demo sale',
      nameHe: 'מבצע חורף להדגמה',
      descAr: 'خصم موسمي على منتجات مختارة',
      descEn: 'Seasonal markdown on selected items',
      descHe: 'הנחה עונתית על פריטים נבחרים',
      discountPct: 15,
      isActive: true,
      startsAt: now,
      endsAt: in30,
      categoryIds: [menCat.id],
      productIds: [],
    },
  });
  await prisma.promotionCampaign.create({
    data: {
      slug: 'cart-boost-demo',
      nameAr: 'حملة السلة',
      nameEn: 'Cart boost (demo)',
      nameHe: 'בונוס עגלה (דמו)',
      kind: 'GENERAL',
      discountType: 'PERCENTAGE',
      discountValue: 8,
      minOrderAmount: 150,
      isActive: true,
      startsAt: now,
      endsAt: in30,
      stackGroup: 'campaign',
      stackable: true,
      priority: 2,
    },
  });
  const matrixRules = [
    { sourceGroup: 'coupon', targetGroup: 'campaign', allowStack: true },
    { sourceGroup: 'coupon', targetGroup: 'auto', allowStack: false },
    { sourceGroup: 'campaign', targetGroup: 'campaign', allowStack: true },
    { sourceGroup: 'campaign', targetGroup: 'auto', allowStack: true },
    { sourceGroup: 'auto', targetGroup: 'auto', allowStack: false },
    { sourceGroup: 'sale', targetGroup: 'campaign', allowStack: true },
    { sourceGroup: 'sale', targetGroup: 'coupon', allowStack: false },
  ];
  for (const rule of matrixRules) {
    await prisma.discountMatrixRule.create({ data: rule });
  }
  await prisma.giftOption.create({
    data: {
      nameAr: 'تغليف هدية',
      nameEn: 'Gift wrap',
      nameHe: 'עטיפת מתנה',
      price: 15,
      description: 'Demo gift wrap option',
      isActive: true,
    },
  });
  console.log('✓ Coupons, auto discount, sale event, campaign, matrix, gift wrap');

  const storeSettings: Array<{ key: string; value: string }> = [
    { key: 'store_name', value: 'أبوليلى' },
    { key: 'currency', value: 'ILS' },
    { key: 'currency_symbol', value: '₪' },
    { key: 'allow_guest_checkout', value: 'true' },
    { key: 'require_phone', value: 'true' },
    { key: 'free_shipping_threshold', value: '350' },
  ];
  for (const s of storeSettings) {
    await prisma.storeSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }
  console.log('✓ Store settings');

  // Seed UI translations from JSON files
  console.log('Seeding UI translations...');
  
  const locales = ['en', 'ar', 'he'];
  
  // Helper to flatten nested object
  function flattenObject(obj: Record<string, any>, prefix = ''): Record<string, string> {
    const result: Record<string, string> = {};
    for (const key in obj) {
      const value = obj[key];
      const newKey = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        Object.assign(result, flattenObject(value, newKey));
      } else {
        result[newKey] = String(value);
      }
    }
    return result;
  }

  // Load and seed translations for each locale
  for (const locale of locales) {
    const messages = await import(`../messages/${locale}.json`);
    const flat = flattenObject(messages.default || messages);
    
    for (const [key, value] of Object.entries(flat)) {
      await prisma.translation.upsert({
        where: { key_locale: { key, locale } },
        update: { value },
        create: { key, locale, value },
      });
    }
    
    console.log(`✓ Seeded ${Object.keys(flat).length} translations for ${locale}`);
  }

  console.log('\n✅ Database seeded successfully!');
  console.log(`   - 5 categories, ${demoProducts.length} ACTIVE products from store.config (real photos via pnpm images:photos)`);
  console.log('   - Delivery zones, coupons, campaigns, gift wrap');
  console.log(`   - Admin email: ${SEED_ADMIN_EMAIL} (password from SEED_ADMIN_PASSWORD or DB-derived secret)`);
  console.log('   - UI translations for ar, en, he');
  console.log('\nRun `pnpm images:photos && pnpm dev` then open http://localhost:3000/ar');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
