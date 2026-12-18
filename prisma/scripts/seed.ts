/**
 * ABOLILA STORE - Database Seed Script
 * 
 * Seeds the database with initial data:
 * - Default admin user
 * - Sample categories
 * - Sample products
 * - Delivery zones
 * - Default settings
 * 
 * Usage:
 *   npx ts-node prisma/scripts/seed.ts
 *   # or
 *   pnpm db:seed
 */

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  getSeedAdminPassword,
  SEED_ADMIN_EMAIL,
} from '../../src/lib/seed-admin-password';

const prisma = new PrismaClient();

const SALT_ROUNDS = 12;

async function main() {
  console.log('🌱 Starting database seed...\n');

  // 1. Create default admin user (password never logged / never a shipped literal)
  console.log('Creating admin user...');
  const adminPassword = await bcrypt.hash(getSeedAdminPassword(), SALT_ROUNDS);
  
  const admin = await prisma.user.upsert({
    where: { email: SEED_ADMIN_EMAIL },
    update: { password: adminPassword },
    create: {
      email: SEED_ADMIN_EMAIL,
      password: adminPassword,
      name: 'Admin',
      role: 'ADMIN',
    },
  });
  console.log(`  ✓ Admin user created: ${admin.email}\n`);

  // 2. Create sample categories
  console.log('Creating categories...');
  const categories = [
    {
      nameEn: 'Shirts',
      nameAr: 'قمصان',
      nameHe: 'חולצות',
      slug: 'shirts',
      description: 'All types of shirts',
    },
    {
      nameEn: 'Pants',
      nameAr: 'بناطيل',
      nameHe: 'מכנסיים',
      slug: 'pants',
      description: 'Jeans, trousers, and more',
    },
    {
      nameEn: 'Dresses',
      nameAr: 'فساتين',
      nameHe: 'שמלות',
      slug: 'dresses',
      description: 'Elegant dresses for all occasions',
    },
    {
      nameEn: 'Outerwear',
      nameAr: 'ملابس خارجية',
      nameHe: 'ביגוד עליון',
      slug: 'outerwear',
      description: 'Jackets, coats, and blazers',
    },
    {
      nameEn: 'Accessories',
      nameAr: 'إكسسوارات',
      nameHe: 'אביזרים',
      slug: 'accessories',
      description: 'Belts, scarves, and more',
    },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
    console.log(`  ✓ Category: ${category.nameEn}`);
  }
  console.log('');

  // 3. Create sample products
  console.log('Creating sample products...');
  const shirtsCategory = await prisma.category.findUnique({
    where: { slug: 'shirts' },
  });
  const pantsCategory = await prisma.category.findUnique({
    where: { slug: 'pants' },
  });
  const dressesCategory = await prisma.category.findUnique({
    where: { slug: 'dresses' },
  });

  const products = [
    {
      nameEn: 'White Cotton Shirt',
      nameAr: 'قميص قطن أبيض',
      nameHe: 'חולצת כותנה לבנה',
      descriptionEn: 'Premium quality 100% cotton shirt',
      descriptionAr: 'قميص قطن ممتاز 100%',
      descriptionHe: 'חולצת כותנה 100% באיכות פרימיום',
      price: 149.99,
      comparePrice: 199.99,
      sku: 'SHIRT-WHT-001',
      stock: 50,
      categoryId: shirtsCategory?.id,
      status: 'ACTIVE',
    },
    {
      nameEn: 'Blue Denim Jeans',
      nameAr: 'بنطال جينز أزرق',
      nameHe: "ג'ינס כחול",
      descriptionEn: 'Classic blue denim jeans',
      descriptionAr: 'بنطال جينز كلاسيكي أزرق',
      descriptionHe: "ג'ינס כחול קלאסי",
      price: 249.99,
      comparePrice: null,
      sku: 'JEANS-BLU-001',
      stock: 30,
      categoryId: pantsCategory?.id,
      status: 'ACTIVE',
    },
    {
      nameEn: 'Red Summer Dress',
      nameAr: 'فستان صيفي أحمر',
      nameHe: 'שמלת קיץ אדומה',
      descriptionEn: 'Beautiful red dress for summer',
      descriptionAr: 'فستان أحمر جميل للصيف',
      descriptionHe: 'שמלה אדומה יפה לקיץ',
      price: 199.99,
      comparePrice: 249.99,
      sku: 'DRESS-RED-001',
      stock: 25,
      categoryId: dressesCategory?.id,
      status: 'ACTIVE',
    },
    {
      nameEn: 'Black Formal Shirt',
      nameAr: 'قميص رسمي أسود',
      nameHe: 'חולצה רשמית שחורה',
      descriptionEn: 'Elegant black formal shirt',
      descriptionAr: 'قميص رسمي أسود أنيق',
      descriptionHe: 'חולצה רשמית שחורה אלגנטית',
      price: 179.99,
      comparePrice: null,
      sku: 'SHIRT-BLK-001',
      stock: 40,
      categoryId: shirtsCategory?.id,
      status: 'ACTIVE',
    },
    {
      nameEn: 'Khaki Chinos',
      nameAr: 'بنطال تشينو كاكي',
      nameHe: "מכנסי צ'ינו חאקי",
      descriptionEn: 'Comfortable khaki chinos',
      descriptionAr: 'بنطال تشينو كاكي مريح',
      descriptionHe: "מכנסי צ'ינו חאקי נוחים",
      price: 189.99,
      comparePrice: 219.99,
      sku: 'PANTS-KHK-001',
      stock: 35,
      categoryId: pantsCategory?.id,
      status: 'ACTIVE',
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: product,
    });
    console.log(`  ✓ Product: ${product.nameEn}`);
  }
  console.log('');

  // 4. Create delivery zones
  console.log('Creating delivery zones...');
  const deliveryZones = [
    {
      nameEn: 'Tel Aviv',
      nameAr: 'تل أبيب',
      nameHe: 'תל אביב',
      price: 25.00,
      minDeliveryDays: 1,
      maxDeliveryDays: 2,
      isActive: true,
    },
    {
      nameEn: 'Jerusalem',
      nameAr: 'القدس',
      nameHe: 'ירושלים',
      price: 30.00,
      minDeliveryDays: 1,
      maxDeliveryDays: 3,
      isActive: true,
    },
    {
      nameEn: 'Haifa',
      nameAr: 'حيفا',
      nameHe: 'חיפה',
      price: 30.00,
      minDeliveryDays: 2,
      maxDeliveryDays: 3,
      isActive: true,
    },
    {
      nameEn: 'Other Cities',
      nameAr: 'مدن أخرى',
      nameHe: 'ערים אחרות',
      price: 40.00,
      minDeliveryDays: 3,
      maxDeliveryDays: 5,
      isActive: true,
    },
    {
      nameEn: 'Express Delivery',
      nameAr: 'توصيل سريع',
      nameHe: 'משלוח מהיר',
      price: 60.00,
      minDeliveryDays: 0,
      maxDeliveryDays: 1,
      isActive: true,
    },
  ];

  for (const zone of deliveryZones) {
    const existing = await prisma.deliveryZone.findFirst({
      where: { nameEn: zone.nameEn },
    });
    if (!existing) {
      await prisma.deliveryZone.create({ data: zone });
      console.log(`  ✓ Delivery Zone: ${zone.nameEn}`);
    } else {
      console.log(`  - Delivery Zone exists: ${zone.nameEn}`);
    }
  }
  console.log('');

  // 5. Create default settings
  console.log('Creating default settings...');
  const settings = [
    { key: 'store_name', value: 'ABOLILA STORE' },
    { key: 'store_email', value: 'info@abolila-store.com' },
    { key: 'store_phone', value: '+972-XX-XXX-XXXX' },
    { key: 'store_address', value: 'Your Store Address' },
    { key: 'currency', value: 'ILS' },
    { key: 'currency_symbol', value: '₪' },
    { key: 'default_language', value: 'he' },
    { key: 'tax_rate', value: '17' },
    { key: 'free_shipping_threshold', value: '300' },
    { key: 'max_order_items', value: '50' },
    { key: 'allow_guest_checkout', value: 'true' },
    { key: 'require_phone', value: 'true' },
    { key: 'maintenance_mode', value: 'false' },
  ];

  for (const setting of settings) {
    await prisma.settings.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
    console.log(`  ✓ Setting: ${setting.key} = ${setting.value}`);
  }
  console.log('');

  // Summary
  const stats = {
    users: await prisma.user.count(),
    categories: await prisma.category.count(),
    products: await prisma.product.count(),
    deliveryZones: await prisma.deliveryZone.count(),
    settings: await prisma.settings.count(),
  };

  console.log('═══════════════════════════════════════');
  console.log('           Seed Complete!              ');
  console.log('═══════════════════════════════════════');
  console.log(`  Users:          ${stats.users}`);
  console.log(`  Categories:     ${stats.categories}`);
  console.log(`  Products:       ${stats.products}`);
  console.log(`  Delivery Zones: ${stats.deliveryZones}`);
  console.log(`  Settings:       ${stats.settings}`);
  console.log('═══════════════════════════════════════\n');

  console.log('⚠️  NEXT STEPS:');
  console.log('  1. Change the default admin password');
  console.log('  2. Update store settings in admin panel');
  console.log('  3. Add real products and categories');
  console.log('  4. Configure payment methods\n');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seed failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
