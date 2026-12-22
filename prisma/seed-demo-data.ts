/**
 * Idempotent DEMO data seed — everything comes from src/config/store.config.ts (no hardcoded data here).
 * Safe to re-run (upserts / "create if missing"). Run:  pnpm db:seed && pnpm images:demo && pnpm db:seed:demo
 * Guard: runs only when NODE_ENV!=="production" or ALLOW_DEMO_SEED=true.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { getSeedStaffPassword } from "../src/lib/seed-admin-password";
import {
  brand, contact, social, regions, deliveryCompanies, categories, HOMEPAGE_CAMPAIGN_SETTING_KEY,
  demoProducts, demoCustomers, demoOrders, demoReturn, mediaStyles, demoSocialPosts,
} from "../src/config/store.config";
import { deliveryZones as configuredZones } from "../src/lib/delivery-zones";
import { demoProductImageUrls, localLookbookPath } from "../src/config/product-photos";
import { demoVariantStock } from "../src/lib/variant-stock";
import { ensurePromos } from "./ensure-promos";

const prisma = new PrismaClient();
const money = (n: number) => Math.round(n * 100) / 100;
const skuPart = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, "");

async function settings() {
  const rows: [string, string][] = [
    ["store_name", brand.name.en], ["store_name_ar", brand.name.ar], ["store_name_he", brand.name.he],
    ["currency", brand.currency], ["currency_symbol", brand.currencySymbol],
    ["free_shipping_threshold", String(brand.freeShippingThreshold)],
    ["allow_guest_checkout", String(brand.allowGuestCheckout)], ["require_phone", String(brand.requirePhone)],
    ["whatsapp_number", contact.whatsapp], ["store_email", contact.email], ["store_phone", contact.phone],
    ["social_instagram", social.instagram], ["social_facebook", social.facebook], ["social_tiktok", social.tiktok],
  ];
  for (const [key, value] of rows)
    await prisma.storeSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  console.log(`✓ settings (${rows.length})`);
}

async function catalog() {
  const catId: Record<string, string> = {};
  for (const c of categories) {
    const cat = await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: { slug: c.slug } });
    catId[c.slug] = cat.id;
    for (const loc of brand.locales)
      await prisma.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: cat.id, locale: loc } },
        update: { name: c.name[loc] }, create: { categoryId: cat.id, locale: loc, name: c.name[loc] },
      });
  }
  console.log(`✓ categories (${categories.length})`);

  for (let pi = 0; pi < demoProducts.length; pi++) {
    const p = demoProducts[pi];
    const data = {
      price: p.price, comparePrice: p.comparePrice ?? null, categoryId: catId[p.category], status: "ACTIVE" as const,
      featured: !!p.featured, outfitSlot: p.outfitSlot ?? null, gender: p.gender,
      styleTags: JSON.stringify(p.styleTags), occasionTags: JSON.stringify(p.occasionTags),
    };
    const prod = await prisma.product.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data } });
    for (const loc of brand.locales)
      await prisma.productTranslation.upsert({
        where: { productId_locale: { productId: prod.id, locale: loc } },
        update: { name: p.name[loc], description: p.description[loc] },
        create: { productId: prod.id, locale: loc, name: p.name[loc], description: p.description[loc] },
      });
    const imgs = [...demoProductImageUrls(p.shape, pi)];
    for (let colorIndex = 0; colorIndex < p.colors.length; colorIndex++) {
      const c = p.colors[colorIndex];
      for (let sizeIndex = 0; sizeIndex < p.sizes.length; sizeIndex++) {
        const size = p.sizes[sizeIndex];
        const sku = `${skuPart(p.slug)}-${skuPart(c.name)}-${skuPart(size)}`;
        const stock = demoVariantStock(
          p.stockPerVariant,
          colorIndex,
          sizeIndex,
          p.sizes.length,
          p.colors.length,
          pi,
        );
        await prisma.productVariant.upsert({
          where: { sku }, update: { color: c.name, colorHex: c.hex, size, images: imgs, stock },
          create: { productId: prod.id, sku, size, color: c.name, colorHex: c.hex, stock, images: imgs },
        });
      }
    }
    await prisma.productImage.deleteMany({ where: { productId: prod.id } });
    await prisma.productImage.createMany({
      data: imgs.map((url, i) => ({ productId: prod.id, url, alt: p.name.en, position: i, sortOrder: i })),
    });
    const attrs: Record<string, string> = {
      style: p.style, material: p.material, fit: p.fit, season: p.season, pattern: p.pattern,
    };
    for (const [fieldKey, value] of Object.entries(attrs)) {
      await prisma.productAttributeValue.upsert({
        where: { productId_fieldKey: { productId: prod.id, fieldKey } },
        update: { value },
        create: { productId: prod.id, fieldKey, value },
      });
    }
  }
  console.log(`✓ products (${demoProducts.length}) with variants + images + attributes`);
}

async function delivery() {
  for (const r of regions)
    await prisma.deliveryZone.upsert({
      where: { slug: r.slug },
      update: { nameAr: r.name.ar, nameEn: r.name.en, nameHe: r.name.he, baseRate: r.baseRate, estimatedDays: r.estimatedDays, taxRate: r.taxRate, isActive: true },
      create: { slug: r.slug, nameAr: r.name.ar, nameEn: r.name.en, nameHe: r.name.he, baseRate: r.baseRate, estimatedDays: r.estimatedDays, taxRate: r.taxRate },
    });
  for (const d of deliveryCompanies) {
    const ex = await prisma.deliveryCompany.findFirst({ where: { nameEn: d.nameEn } });
    if (!ex) await prisma.deliveryCompany.create({ data: { ...d, isActive: true } });
  }
  for (const r of regions) {
    const zone = await prisma.deliveryZone.findUnique({ where: { slug: r.slug } });
    const fallback = configuredZones.find((z) => z.id === r.slug);
    if (!zone || !fallback) continue;
    const existing = await prisma.deliveryCity.count({ where: { zoneId: zone.id } });
    if (existing === 0) {
      await prisma.deliveryCity.createMany({
        data: fallback.cities.map((c) => ({
          zoneId: zone.id,
          nameAr: c.nameAr,
          nameEn: c.nameEn,
          nameHe: c.nameHe,
          isActive: true,
        })),
      });
    }
  }
  console.log(`✓ delivery zones (${regions.length}) + companies (${deliveryCompanies.length})`);
}

async function promos() {
  const counts = await ensurePromos(prisma);
  console.log(
    `✓ coupons (${counts.coupons}) + campaigns (${counts.campaigns}) + sales (${counts.saleEvents}) + auto (${counts.autoDiscounts})`,
  );
}

async function ordersAndOps() {
  const hash = await bcrypt.hash(getSeedStaffPassword(), 10);
  const users = [];
  for (const c of demoCustomers) {
    const u = await prisma.user.upsert({
      where: { email: c.email }, update: { name: c.name, phone: c.phone },
      create: { email: c.email, name: c.name, phone: c.phone, password: hash, role: "CUSTOMER" },
    });
    users.push(u);
    if (!(await prisma.customerAddress.findFirst({ where: { userId: u.id } })))
      await prisma.customerAddress.create({
        data: { userId: u.id, label: "Home", fullName: c.name, phone: c.phone, zoneSlug: c.zone, city: c.city, street: c.street, isDefault: true },
      });
  }
  const companies = await prisma.deliveryCompany.findMany({ orderBy: { sortOrder: "asc" } });
  const createdOrders: string[] = [];

  for (let i = 0; i < demoOrders.length; i++) {
    const o = demoOrders[i], number = `DEMO-${String(i + 1).padStart(4, "0")}`;
    let order = await prisma.order.findUnique({ where: { orderNumber: number } });
    if (!order) {
      const cust = demoCustomers[o.customer], zone = regions.find((r) => r.slug === cust.zone)!;
      const lines = [];
      let subtotal = 0;
      for (const [slug, qty] of o.items) {
        const v = await prisma.productVariant.findFirst({ where: { product: { slug } }, include: { product: true }, orderBy: { sku: "asc" } });
        if (!v) throw new Error(`demo variant missing for ${slug} — run catalog seed first`);
        lines.push({ v, qty }); subtotal += Number(v.product.price) * qty;
      }
      const shipping = subtotal >= brand.freeShippingThreshold ? 0 : zone.baseRate;
      const tax = money(((subtotal) * zone.taxRate) / 100);
      const courier = o.courier !== undefined ? companies[o.courier] : undefined;
      const delivered = o.status === "DELIVERED" || o.status === "RETURNED";
      order = await prisma.order.create({
        data: {
          orderNumber: number, customerId: users[o.customer].id, customerName: cust.name, status: o.status,
          subtotal: money(subtotal), shipping, taxAmount: tax, taxRate: zone.taxRate, total: money(subtotal + shipping + tax),
          shippingAddress: { name: cust.name, phone: cust.phone, city: cust.city, street: cust.street, zone: cust.zone },
          shippingCity: cust.city, shippingZone: cust.zone, phone: cust.phone, paymentMethod: brand.paymentMethod,
          paymentStatus: o.cashCollected ? "PAID" : "UNPAID",
          deliveryCompanyId: courier?.id, deliveryCompany: courier?.nameEn, trackingNumber: courier ? `TRK${1000 + i}` : null,
          sentToDeliveryAt: courier ? new Date() : null, deliveredAt: delivered ? new Date() : null,
          items: { create: lines.map(({ v, qty }) => ({ productVariantId: v.id, quantity: qty, price: v.product.price })) },
          statusHistory: { create: ["PENDING", o.status].filter((s, k, a) => a.indexOf(s) === k).map((s) => ({ status: s as never, note: "demo" })) },
        },
      });
      for (const { v, qty } of lines)
        await prisma.stockLog.create({ data: { variantId: v.id, quantity: -qty, reason: "SALE", note: `Order ${number}` } });
      if (o.cashCollected)
        await prisma.orderCashCollection.create({ data: { orderId: order.id, amount: order.total, note: "demo" } });
    }
    createdOrders.push(order.id);
  }

  const ret = createdOrders[demoReturn.orderIndex];
  if (ret && !(await prisma.returnRequest.findFirst({ where: { orderId: ret } })))
    await prisma.returnRequest.create({
      data: { orderId: ret, phone: demoCustomers[demoOrders[demoReturn.orderIndex].customer].phone, reason: demoReturn.reason, status: demoReturn.status },
    });
  console.log(`✓ customers (${users.length}), orders (${createdOrders.length}), cash collections, stock logs, 1 return`);
}

async function mediaAndSocial() {
  const feat = demoProducts.filter((p) => p.featured);
  for (let i = 0; i < mediaStyles.length; i++) {
    const m = mediaStyles[i], p = feat[i % Math.max(feat.length, 1)] ?? demoProducts[i % demoProducts.length];
    const prod = await prisma.product.findUnique({ where: { slug: p.slug } });
    const url = localLookbookPath(m.style);
    const existing = await prisma.mediaAsset.findFirst({ where: { style: m.style, model: "demo-placeholder" } });
    if (existing) {
      await prisma.mediaAsset.update({
        where: { id: existing.id },
        data: { url, productId: prod?.id ?? existing.productId, prompt: m.prompt.replace("[PRODUCT]", p.name.en) },
      });
    } else {
      await prisma.mediaAsset.create({
        data: {
          productId: prod?.id, kind: m.kind, style: m.style, prompt: m.prompt.replace("[PRODUCT]", p.name.en),
          model: "demo-placeholder", seed: String(1000 + i), url,
          status: i < 2 ? "APPROVED" : "PENDING",
        },
      });
    }
  }
  if ((await prisma.socialPost.count()) === 0) {
    const approved = await prisma.mediaAsset.findFirst({ where: { status: "APPROVED" } });
    for (const s of demoSocialPosts)
      await prisma.socialPost.create({ data: { platform: s.platform, caption: s.caption.ar, mediaAssetId: approved?.id, status: "DRAFT" } });
  }
  console.log(`✓ media assets + social drafts (real lookbook photos)`);
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    console.log("⏭ demo data skipped in production without ALLOW_DEMO_SEED=true");
    return;
  }
  await settings(); await catalog(); await delivery(); await promos(); await ordersAndOps(); await mediaAndSocial();
  try {
    const { spawnSync } = await import("node:child_process");
    const embed = spawnSync("pnpm", ["visual-search:seed"], { stdio: "inherit", env: process.env });
    if (embed.status !== 0) console.warn("⚠ visual search embeddings skipped");
  } catch (err) {
    console.warn("⚠ visual search embeddings skipped", err);
  }
  console.log(
    "Done. Demo customers use SEED_STAFF_PASSWORD / SEED_ADMIN_PASSWORD when set (else ephemeral).",
  );
}

main().catch((e) => { console.error("❌ demo seed failed:", e); process.exit(1); }).finally(() => prisma.$disconnect());
