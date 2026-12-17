/**
 * @fileoverview Database seed script
 * 
 * Creates initial data:
 * - Admin user
 * - Sample categories
 * - Sample products
 * - Delivery zones
 * - Store settings
 * 
 * Usage: npx ts-node prisma/scripts/seed.ts
 * Or: npm run db:seed
 * 
 * @module prisma/scripts/seed
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@abolila.com' },
    update: { role: 'SUPER_ADMIN' },
    create: {
      email: 'admin@abolila.com',
      password: adminPassword,
      name: 'Admin',
      role: 'SUPER_ADMIN',
      phone: '+972501234567',
    },
  })
  console.log('✅ Admin user created:', admin.email)

  // Create staff user
  const staffPassword = await bcrypt.hash('staff123', 12)
  const staff = await prisma.user.upsert({
    where: { email: 'staff@abolila.com' },
    update: {},
    create: {
      email: 'staff@abolila.com',
      password: staffPassword,
      name: 'Staff Member',
      role: 'STAFF',
      phone: '+972509876543',
    },
  })
  console.log('✅ Staff user created:', staff.email)

  // Create categories
  const categories = [
    { slug: 'mens', nameEn: "Men's Clothing", nameAr: 'ملابس رجالية', nameHe: 'ביגוד לגברים' },
    { slug: 'womens', nameEn: "Women's Clothing", nameAr: 'ملابس نسائية', nameHe: 'ביגוד לנשים' },
    { slug: 'kids', nameEn: "Kids' Clothing", nameAr: 'ملابس أطفال', nameHe: 'ביגוד לילדים' },
    { slug: 'accessories', nameEn: 'Accessories', nameAr: 'إكسسوارات', nameHe: 'אביזרים' },
  ]

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    })
  }
  console.log('✅ Categories created:', categories.length)

  // Get mens category for sample products
  const mensCategory = await prisma.category.findUnique({
    where: { slug: 'mens' },
  })

  // Create sample products
  const products = [
    {
      sku: 'TSHIRT-001',
      slug: 'classic-cotton-tshirt',
      nameEn: 'Classic Cotton T-Shirt',
      nameAr: 'تيشيرت قطني كلاسيكي',
      nameHe: 'חולצת טי כותנה קלאסית',
      descriptionEn: 'Premium quality cotton t-shirt for everyday comfort.',
      descriptionAr: 'تيشيرت قطني عالي الجودة للراحة اليومية.',
      descriptionHe: 'חולצת טי כותנה באיכות פרימיום לנוחות יומיומית.',
      price: 29.99,
      compareAtPrice: 39.99,
      costPrice: 12.00,
      categoryId: mensCategory?.id,
      status: 'ACTIVE',
      isFeatured: true,
      tags: 'tshirt,cotton,basic',
    },
    {
      sku: 'JEANS-001',
      slug: 'slim-fit-jeans',
      nameEn: 'Slim Fit Jeans',
      nameAr: 'جينز ضيق',
      nameHe: "ג'ינס צר",
      descriptionEn: 'Modern slim fit jeans with stretch comfort.',
      descriptionAr: 'جينز ضيق عصري مع راحة المطاط.',
      descriptionHe: "ג'ינס צר מודרני עם נוחות גמישה.",
      price: 59.99,
      compareAtPrice: 79.99,
      costPrice: 25.00,
      categoryId: mensCategory?.id,
      status: 'ACTIVE',
      isFeatured: true,
      tags: 'jeans,denim,slim',
    },
    {
      sku: 'HOODIE-001',
      slug: 'cozy-hoodie',
      nameEn: 'Cozy Fleece Hoodie',
      nameAr: 'هودي صوف مريح',
      nameHe: 'קפוצון פליז נעים',
      descriptionEn: 'Warm and comfortable fleece hoodie for cold days.',
      descriptionAr: 'هودي صوف دافئ ومريح للأيام الباردة.',
      descriptionHe: 'קפוצון פליז חם ונוח לימים קרים.',
      price: 49.99,
      compareAtPrice: null,
      costPrice: 20.00,
      categoryId: mensCategory?.id,
      status: 'ACTIVE',
      isFeatured: false,
      tags: 'hoodie,fleece,winter',
    },
  ]

  for (const prod of products) {
    const product = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {},
      create: prod,
    })

    // Create variants for each product
    const sizes = ['S', 'M', 'L', 'XL']
    const colors = [
      { name: 'Black', code: '#000000' },
      { name: 'White', code: '#FFFFFF' },
      { name: 'Navy', code: '#000080' },
    ]

    for (const size of sizes) {
      for (const color of colors) {
        const variantSku = `${prod.sku}-${size}-${color.name.toUpperCase()}`
        await prisma.productVariant.upsert({
          where: { sku: variantSku },
          update: {},
          create: {
            productId: product.id,
            sku: variantSku,
            size,
            color: color.name,
            colorCode: color.code,
            stock: Math.floor(Math.random() * 50) + 10,
            lowStockThreshold: 5,
          },
        })
      }
    }
  }
  console.log('✅ Products created:', products.length)

  // Create delivery zones
  const zones = [
    {
      nameEn: 'Central',
      nameAr: 'المركز',
      nameHe: 'מרכז',
      rate: 15.00,
      estimatedDays: 2,
    },
    {
      nameEn: 'North',
      nameAr: 'الشمال',
      nameHe: 'צפון',
      rate: 20.00,
      estimatedDays: 3,
    },
    {
      nameEn: 'South',
      nameAr: 'الجنوب',
      nameHe: 'דרום',
      rate: 25.00,
      estimatedDays: 4,
    },
  ]

  let zoneCount = 0
  for (const zone of zones) {
    const existing = await prisma.deliveryZone.findFirst({
      where: { nameEn: zone.nameEn },
    })
    const row =
      existing ??
      (await prisma.deliveryZone.create({
        data: zone,
      }))
    zoneCount++
    const cityExists = await prisma.deliveryCity.findFirst({
      where: { zoneId: row.id },
    })
    if (!cityExists) {
      await prisma.deliveryCity.create({
        data: {
          zoneId: row.id,
          nameEn: 'Configure cities in admin',
          nameAr: 'أضف المدن من لوحة التحكم',
          nameHe: 'הגדר ערים בניהול',
        },
      })
    }
  }
  console.log('✅ Delivery zones created:', zoneCount)

  // Inactive example delivery company (fees/names editable in admin)
  await prisma.deliveryCompany.upsert({
    where: { id: 'example-inactive-courier' },
    update: {},
    create: {
      id: 'example-inactive-courier',
      nameEn: 'Example Courier (inactive)',
      nameAr: 'شركة توصيل مثال (غير مفعّلة)',
      nameHe: 'שליח לדוגמה (לא פעיל)',
      fee: 0,
      isActive: false,
      notes: 'Template row — set your real company name and fees in admin.',
      sortOrder: 99,
    },
  })
  console.log('✅ Example delivery company seeded (inactive)')

  // Create store settings
  const settings = [
    { key: 'store_name', value: 'AboLila' },
    { key: 'store_name_ar', value: 'أبوليلى' },
    { key: 'store_name_he', value: 'אבוליילי' },
    { key: 'store_email', value: 'info@abolila.com' },
    { key: 'store_phone', value: '+972501234567' },
    { key: 'store_address', value: 'Tel Aviv, Israel' },
    { key: 'currency', value: 'ILS' },
    { key: 'low_stock_threshold', value: '5' },
  ]

  for (const setting of settings) {
    await prisma.storeSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    })
  }
  console.log('✅ Store settings created:', settings.length)

  console.log('🎉 Database seeding completed!')
  console.log('')
  console.log('Login credentials (MUST change before production):')
  console.log('  Super Admin: admin@abolila.com / admin123')
  console.log('  Staff: staff@abolila.com / staff123')
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
