import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const SALT_ROUNDS = 12;

type LocaleTriple = { en: string; ar: string; he: string };

function triTranslations(name: LocaleTriple, description: LocaleTriple) {
  return [
    { locale: 'en', name: name.en, description: description.en },
    { locale: 'ar', name: name.ar, description: description.ar },
    { locale: 'he', name: name.he, description: description.he },
  ];
}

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
            key: 'material',
            type: 'text',
            sortOrder: 0,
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
            sortOrder: 1,
            options: JSON.stringify(['Regular', 'Slim', 'Relaxed']),
            translations: {
              create: [
                { locale: 'en', label: 'Fit' },
                { locale: 'ar', label: 'القصة' },
                { locale: 'he', label: 'גזרה' },
              ],
            },
          },
          {
            key: 'care',
            type: 'text',
            sortOrder: 2,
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

  // Create products
  const products: {
    slug: string;
    categoryId: string;
    price: number;
    comparePrice: number | null;
    featured: boolean;
    translations: { locale: string; name: string; description?: string }[];
    images: string[];
    variants: { size: string; color: string; colorHex: string; stock: number; sku: string }[];
    outfitSlot?: string;
    gender?: string;
    styleTags?: string[];
    occasionTags?: string[];
    attributes?: Record<string, string>;
  }[] = [
    // Men's products
    {
      slug: 'classic-white-tshirt',
      categoryId: menCat.id,
      price: 29.99,
      comparePrice: 39.99,
      featured: true,
      translations: [
        { locale: 'en', name: 'Classic White T-Shirt'},
        { locale: 'ar', name: 'تيشيرت أبيض كلاسيكي'},
        { locale: 'he', name: 'חולצת טי לבנה קלאסית'},
      ],
      images: [
        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800',
        'https://images.unsplash.com/photo-1622445275576-721325763afe?w=800',
      ],
      outfitSlot: 'shirt',
      gender: 'men',
      styleTags: ['classic', 'minimal'],
      occasionTags: ['casual', 'work'],
      attributes: {
        material: '100% cotton',
        fit: 'Regular',
        care: 'Machine wash cold',
      },
      variants: [
        { size: 'S', color: 'White', colorHex: '#FFFFFF', stock: 15, sku: 'CWT-S-WHT' },
        { size: 'M', color: 'White', colorHex: '#FFFFFF', stock: 25, sku: 'CWT-M-WHT' },
        { size: 'L', color: 'White', colorHex: '#FFFFFF', stock: 20, sku: 'CWT-L-WHT' },
        { size: 'XL', color: 'White', colorHex: '#FFFFFF', stock: 10, sku: 'CWT-XL-WHT' },
        { size: 'M', color: 'Black', colorHex: '#000000', stock: 18, sku: 'CWT-M-BLK' },
        { size: 'L', color: 'Black', colorHex: '#000000', stock: 12, sku: 'CWT-L-BLK' },
      ],
    },
    {
      slug: 'slim-fit-jeans',
      categoryId: menCat.id,
      price: 79.99,
      comparePrice: null,
      featured: true,
      translations: [
        { locale: 'en', name: 'Slim Fit Jeans'},
        { locale: 'ar', name: 'جينز سليم فيت'},
        { locale: 'he', name: 'ג\'ינס סלים פיט'},
      ],
      images: [
        'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800',
        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800',
      ],
      attributes: {
        material: 'Cotton stretch denim',
        fit: 'Slim',
        care: 'Wash inside out',
      },
      variants: [
        { size: '30', color: 'Blue', colorHex: '#1E3A5F', stock: 8, sku: 'SFJ-30-BLU' },
        { size: '32', color: 'Blue', colorHex: '#1E3A5F', stock: 15, sku: 'SFJ-32-BLU' },
        { size: '34', color: 'Blue', colorHex: '#1E3A5F', stock: 12, sku: 'SFJ-34-BLU' },
        { size: '36', color: 'Blue', colorHex: '#1E3A5F', stock: 6, sku: 'SFJ-36-BLU' },
      ],
    },
    {
      slug: 'mens-casual-jacket',
      categoryId: menCat.id,
      price: 129.99,
      comparePrice: null,
      featured: true,
      translations: [
        { locale: 'en', name: 'Casual Jacket'},
        { locale: 'ar', name: 'جاكيت رجالي كاجوال'},
        { locale: 'he', name: 'ז\'קט קז\'ואל לגברים'},
      ],
      images: [
        'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800',
        'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800',
      ],
      outfitSlot: 'jacket',
      gender: 'men',
      styleTags: ['modern', 'classic'],
      occasionTags: ['casual', 'work', 'outdoor'],
      attributes: {
        material: 'Cotton twill',
        fit: 'Regular',
        care: 'Dry clean recommended',
      },
      variants: [
        { size: 'M', color: 'Black', colorHex: '#000000', stock: 8, sku: 'MCJ-M-BLK' },
        { size: 'L', color: 'Black', colorHex: '#000000', stock: 10, sku: 'MCJ-L-BLK' },
        { size: 'L', color: 'Olive', colorHex: '#556B2F', stock: 6, sku: 'MCJ-L-OLV' },
      ],
    },
    // Women's products
    {
      slug: 'floral-summer-dress',
      categoryId: womenCat.id,
      price: 89.99,
      comparePrice: 119.99,
      featured: true,
      translations: [
        { locale: 'en', name: 'Floral Summer Dress'},
        { locale: 'ar', name: 'فستان صيفي زهري'},
        { locale: 'he', name: 'שמלת קיץ פרחונית'},
      ],
      images: [
        'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800',
        'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800',
      ],
      outfitSlot: 'blouse',
      gender: 'women',
      styleTags: ['elegant', 'modern', 'classic'],
      occasionTags: ['casual', 'evening'],
      attributes: {
        material: 'Viscose blend',
        fit: 'Regular',
        care: 'Hand wash',
      },
      variants: [
        { size: 'XS', color: 'Pink', colorHex: '#FFB6C1', stock: 5, sku: 'FSD-XS-PNK' },
        { size: 'S', color: 'Pink', colorHex: '#FFB6C1', stock: 10, sku: 'FSD-S-PNK' },
        { size: 'M', color: 'Pink', colorHex: '#FFB6C1', stock: 15, sku: 'FSD-M-PNK' },
        { size: 'L', color: 'Pink', colorHex: '#FFB6C1', stock: 8, sku: 'FSD-L-PNK' },
        { size: 'S', color: 'Blue', colorHex: '#87CEEB', stock: 7, sku: 'FSD-S-BLU' },
        { size: 'M', color: 'Blue', colorHex: '#87CEEB', stock: 9, sku: 'FSD-M-BLU' },
      ],
    },
    {
      slug: 'elegant-blazer',
      categoryId: womenCat.id,
      price: 149.99,
      comparePrice: null,
      featured: false,
      translations: [
        { locale: 'en', name: 'Elegant Blazer'},
        { locale: 'ar', name: 'بليزر أنيق'},
        { locale: 'he', name: 'בלייזר אלגנטי'},
      ],
      images: [
        'https://images.unsplash.com/photo-1591085686350-798c0f9faa7f?w=800',
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800',
      ],
      outfitSlot: 'jacket',
      gender: 'women',
      styleTags: ['elegant', 'classic', 'modern'],
      occasionTags: ['work', 'formal', 'casual'],
      attributes: {
        material: 'Wool blend',
        fit: 'Slim',
        care: 'Dry clean only',
      },
      variants: [
        { size: 'S', color: 'Black', colorHex: '#000000', stock: 6, sku: 'ELB-S-BLK' },
        { size: 'M', color: 'Black', colorHex: '#000000', stock: 10, sku: 'ELB-M-BLK' },
        { size: 'L', color: 'Black', colorHex: '#000000', stock: 8, sku: 'ELB-L-BLK' },
        { size: 'M', color: 'Navy', colorHex: '#000080', stock: 5, sku: 'ELB-M-NVY' },
      ],
    },
    // Kids' products
    {
      slug: 'kids-graphic-tee',
      categoryId: kidsCat.id,
      price: 19.99,
      comparePrice: 24.99,
      featured: true,
      translations: [
        { locale: 'en', name: 'Kids Graphic Tee'},
        { locale: 'ar', name: 'تيشيرت أطفال مطبوع'},
        { locale: 'he', name: 'חולצת טי מודפסת לילדים'},
      ],
      images: [
        'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=800',
        'https://images.unsplash.com/photo-1543087903-1ac2ec7aa8c5?w=800',
      ],
      outfitSlot: 'shirt',
      gender: 'kids',
      styleTags: ['street', 'modern'],
      occasionTags: ['casual'],
      attributes: {
        material: '100% cotton',
        fit: 'Regular',
        care: 'Machine wash',
      },
      variants: [
        { size: '3-4Y', color: 'Red', colorHex: '#FF4444', stock: 12, sku: 'KGT-34-RED' },
        { size: '5-6Y', color: 'Red', colorHex: '#FF4444', stock: 15, sku: 'KGT-56-RED' },
        { size: '7-8Y', color: 'Red', colorHex: '#FF4444', stock: 10, sku: 'KGT-78-RED' },
        { size: '5-6Y', color: 'Blue', colorHex: '#4444FF', stock: 8, sku: 'KGT-56-BLU' },
        { size: '7-8Y', color: 'Blue', colorHex: '#4444FF', stock: 10, sku: 'KGT-78-BLU' },
      ],
    },
    // Shoes
    {
      slug: 'classic-sneakers',
      categoryId: shoesCat.id,
      price: 99.99,
      comparePrice: 129.99,
      featured: true,
      translations: [
        { locale: 'en', name: 'Classic Sneakers'},
        { locale: 'ar', name: 'حذاء رياضي كلاسيكي'},
        { locale: 'he', name: 'נעלי ספורט קלאסיות'},
      ],
      images: [
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
        'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800',
      ],
      outfitSlot: 'shoes',
      gender: 'unisex',
      styleTags: ['classic', 'street'],
      occasionTags: ['casual', 'work'],
      attributes: {
        upper: 'Leather',
        sole: 'Rubber cupsole',
      },
      variants: [
        { size: '40', color: 'White', colorHex: '#FFFFFF', stock: 8, sku: 'CSN-40-WHT' },
        { size: '41', color: 'White', colorHex: '#FFFFFF', stock: 12, sku: 'CSN-41-WHT' },
        { size: '42', color: 'White', colorHex: '#FFFFFF', stock: 15, sku: 'CSN-42-WHT' },
        { size: '43', color: 'White', colorHex: '#FFFFFF', stock: 10, sku: 'CSN-43-WHT' },
        { size: '42', color: 'Black', colorHex: '#000000', stock: 8, sku: 'CSN-42-BLK' },
        { size: '43', color: 'Black', colorHex: '#000000', stock: 6, sku: 'CSN-43-BLK' },
      ],
    },
    {
      slug: 'leather-boots',
      categoryId: shoesCat.id,
      price: 179.99,
      comparePrice: null,
      featured: false,
      translations: [
        { locale: 'en', name: 'Leather Boots'},
        { locale: 'ar', name: 'حذاء جلد طويل'},
        { locale: 'he', name: 'מגפי עור'},
      ],
      images: [
        'https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800',
        'https://images.unsplash.com/photo-1605812860427-4024433a70fd?w=800',
      ],
      outfitSlot: 'boots',
      gender: 'men',
      styleTags: ['classic', 'modern'],
      occasionTags: ['outdoor', 'work', 'casual'],
      attributes: {
        upper: 'Full-grain leather',
        sole: 'Grip rubber',
      },
      variants: [
        { size: '40', color: 'Brown', colorHex: '#8B4513', stock: 5, sku: 'LTB-40-BRN' },
        { size: '41', color: 'Brown', colorHex: '#8B4513', stock: 8, sku: 'LTB-41-BRN' },
        { size: '42', color: 'Brown', colorHex: '#8B4513', stock: 10, sku: 'LTB-42-BRN' },
        { size: '43', color: 'Brown', colorHex: '#8B4513', stock: 6, sku: 'LTB-43-BRN' },
      ],
    },
    // Accessories
    {
      slug: 'leather-belt',
      categoryId: accessoriesCat.id,
      price: 49.99,
      comparePrice: 59.99,
      featured: true,
      translations: [
        { locale: 'en', name: 'Leather Belt'},
        { locale: 'ar', name: 'حزام جلد'},
        { locale: 'he', name: 'חגורת עור'},
      ],
      images: [
        'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800',
        'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=800',
      ],
      outfitSlot: 'belt',
      gender: 'unisex',
      styleTags: ['classic', 'minimal'],
      occasionTags: ['casual', 'work', 'formal'],
      attributes: {
        material: 'Genuine leather',
        fit: 'Regular',
        care: 'Wipe clean',
      },
      variants: [
        { size: 'S', color: 'Black', colorHex: '#000000', stock: 15, sku: 'LTB-S-BLK' },
        { size: 'M', color: 'Black', colorHex: '#000000', stock: 20, sku: 'LTB-M-BLK' },
        { size: 'L', color: 'Black', colorHex: '#000000', stock: 12, sku: 'LTB-L-BLK' },
        { size: 'M', color: 'Brown', colorHex: '#8B4513', stock: 10, sku: 'LTB-M-BRN' },
        { size: 'L', color: 'Brown', colorHex: '#8B4513', stock: 8, sku: 'LTB-L-BRN' },
      ],
    },
    {
      slug: 'canvas-backpack',
      categoryId: accessoriesCat.id,
      price: 69.99,
      comparePrice: null,
      featured: false,
      translations: [
        { locale: 'en', name: 'Canvas Backpack'},
        { locale: 'ar', name: 'حقيبة ظهر قماشية'},
        { locale: 'he', name: 'תיק גב קנבס'},
      ],
      images: [
        'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800',
        'https://images.unsplash.com/photo-1581605405669-fcdf81165afa?w=800',
      ],
      variants: [
        { size: 'One Size', color: 'Gray', colorHex: '#808080', stock: 20, sku: 'CBP-OS-GRY' },
        { size: 'One Size', color: 'Black', colorHex: '#000000', stock: 15, sku: 'CBP-OS-BLK' },
        { size: 'One Size', color: 'Navy', colorHex: '#000080', stock: 10, sku: 'CBP-OS-NVY' },
      ],
    },
    {
      slug: 'silk-scarf',
      categoryId: accessoriesCat.id,
      price: 59.99,
      comparePrice: 79.99,
      featured: true,
      translations: [
        { locale: 'en', name: 'Silk Scarf'},
        { locale: 'ar', name: 'وشاح حرير'},
        { locale: 'he', name: 'צעיף משי'},
      ],
      images: [
        'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800',
        'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=800',
      ],
      variants: [
        { size: 'One Size', color: 'Red', colorHex: '#DC143C', stock: 8, sku: 'SSC-OS-RED' },
        { size: 'One Size', color: 'Blue', colorHex: '#4169E1', stock: 10, sku: 'SSC-OS-BLU' },
        { size: 'One Size', color: 'Gold', colorHex: '#FFD700', stock: 6, sku: 'SSC-OS-GLD' },
      ],
    },
  ];

  function defaultDescription(name: string, locale: string): string {
    if (locale === 'ar') {
      return `${name} — قطعة من مجموعة أبوليلى. الدفع عند الاستلام فقط.`;
    }
    if (locale === 'he') {
      return `${name} — פריט מקולקציית אבוליילי. תשלום במזומן במסירה בלבד.`;
    }
    return `${name}. From the AboLila collection. Cash on delivery only.`;
  }

  for (const productData of products) {
    await prisma.product.create({
      data: {
        slug: productData.slug,
        categoryId: productData.categoryId,
        price: productData.price,
        comparePrice: productData.comparePrice,
        status: 'ACTIVE',
        featured: productData.featured,
        outfitSlot: productData.outfitSlot ?? null,
        gender: productData.gender ?? null,
        styleTags: productData.styleTags ? JSON.stringify(productData.styleTags) : null,
        occasionTags: productData.occasionTags ? JSON.stringify(productData.occasionTags) : null,
        translations: {
          create: productData.translations.map((t) => ({
            locale: t.locale,
            name: t.name,
            description: t.description ?? defaultDescription(t.name, t.locale),
          })),
        },
        images: {
          create: productData.images.map((url, index) => ({
            url,
            alt: productData.translations[0].name,
            position: index,
          })),
        },
        variants: {
          create: productData.variants,
        },
        attributeValues: productData.attributes
          ? {
              create: Object.entries(productData.attributes).map(([fieldKey, value]) => ({
                fieldKey,
                value,
              })),
            }
          : undefined,
      },
    });

    console.log(`✓ Created product: ${productData.translations[0].name}`);
  }

  // Extra demo SKU for catalog depth + out-of-stock variant
  await prisma.product.create({
    data: {
      slug: 'mens-linen-shirt',
      categoryId: menCat.id,
      price: 109.99,
      comparePrice: 139.99,
      status: 'ACTIVE',
      featured: false,
      outfitSlot: 'shirt',
      gender: 'men',
      styleTags: JSON.stringify(['modern', 'classic']),
      occasionTags: JSON.stringify(['casual', 'work']),
      translations: {
        create: triTranslations(
          {
            en: 'Linen Summer Shirt',
            ar: 'قميص كتان صيفي',
            he: 'חולצת פשתן לקיץ',
          },
          {
            en: 'Breathable linen shirt for warm days. COD only.',
            ar: 'قميص كتان خفيف للأيام الدافئة. الدفع عند الاستلام.',
            he: 'חולצת פשתן אוורירית לימים חמים. תשלום במסירה.',
          },
        ),
      },
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800',
            alt: 'Linen Summer Shirt',
            position: 0,
          },
        ],
      },
      variants: {
        create: [
          { size: 'M', color: 'Sand', colorHex: '#C2B280', stock: 0, sku: 'MLS-M-SND' },
          { size: 'L', color: 'Sand', colorHex: '#C2B280', stock: 7, sku: 'MLS-L-SND' },
        ],
      },
      attributeValues: {
        create: [
          { fieldKey: 'material', value: 'Linen' },
          { fieldKey: 'fit', value: 'Regular' },
          { fieldKey: 'care', value: 'Line dry' },
        ],
      },
    },
  });
  console.log('✓ Created product: Linen Summer Shirt');

  console.log('✓ Created products with variants and outfit metadata');

  const productionSeed = process.env.NODE_ENV === 'production';
  console.log('Seeding admin users...');

  if (productionSeed) {
    const existingAdmins = await prisma.user.count({ where: { role: 'ADMIN' } });
    if (existingAdmins === 0) {
      const bootstrapPassword = randomBytes(24).toString('base64url');
      const password = await hashPassword(bootstrapPassword);
      await prisma.user.create({
        data: {
          email: 'admin@abolila-store.com',
          password,
          name: 'AboLila Admin',
          role: 'ADMIN',
        },
      });
      console.log(
        '✓ Bootstrap admin admin@abolila-store.com (password generated at seed; not logged)',
      );
    } else {
      console.log('✓ Admin users already exist — skipped bootstrap');
    }
  } else {
    const demoUsers: Array<{
      email: string;
      password: string;
      name: string;
      role: 'ADMIN' | 'STAFF';
    }> = [
      {
        email: 'admin@abolila-store.com',
        password: 'admin123456',
        name: 'AboLila Admin',
        role: 'ADMIN',
      },
    ];
    for (const u of demoUsers) {
      const password = await hashPassword(u.password);
      await prisma.user.upsert({
        where: { email: u.email },
        update: { password, name: u.name, role: u.role },
        create: { email: u.email, password, name: u.name, role: u.role },
      });
      console.log(`✓ User ${u.email} (${u.role}) — password: ${u.password}`);
    }

    const legacyAdminHash = await hashPassword('admin123');
    await prisma.user.upsert({
      where: { email: 'admin@abolila.com' },
      update: { password: legacyAdminHash, name: 'Admin', role: 'ADMIN' },
      create: {
        email: 'admin@abolila.com',
        password: legacyAdminHash,
        name: 'Admin',
        role: 'ADMIN',
      },
    });
    const staffHash = await hashPassword('staff123');
    await prisma.user.upsert({
      where: { email: 'staff@abolila.com' },
      update: { password: staffHash, name: 'Staff', role: 'STAFF' },
      create: {
        email: 'staff@abolila.com',
        password: staffHash,
        name: 'Staff',
        role: 'STAFF',
      },
    });
    console.log('✓ Legacy admin@abolila.com / admin123 and staff@abolila.com / staff123');
  }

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
  console.log('   - 5 categories, 11 ACTIVE products with images & variants');
  console.log('   - Delivery zones, coupons, campaigns, gift wrap');
  if (!productionSeed) {
    console.log('   - Admin: admin@abolila-store.com / admin123456');
  }
  console.log('   - UI translations for ar, en, he');
  console.log('\nRun `pnpm dev` then open http://localhost:3000/ar');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
