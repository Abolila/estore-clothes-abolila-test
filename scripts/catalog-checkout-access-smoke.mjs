/**
 * Local smoke for published-product reads, checkout guards, staff order pages,
 * and product create variants. Requires pnpm start and a seeded database.
 * Never prints passwords or cookies.
 */
import { PrismaClient } from "@prisma/client";
import {
  getSeedAdminPassword,
  getSeedStaffPassword,
  SEED_ADMIN_EMAIL,
  SEED_STAFF_EMAIL,
} from "./seed-admin-password.mjs";

const base = process.env.BASE_URL || process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const prisma = new PrismaClient();
const failures = [];

function cookieFrom(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  const list = raw.length ? raw : [res.headers.get("set-cookie")].filter(Boolean);
  return list
    .map((entry) => String(entry).split(";")[0])
    .filter(Boolean)
    .join("; ");
}

async function login(email, password) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    failures.push(`login ${email}: ${res.status}`);
    return "";
  }
  return cookieFrom(res);
}

function checkoutBody(variantId, quantity) {
  return {
    items: [{ variantId, quantity }],
    phone: "0599123456",
    customerName: "Access Smoke",
    shippingCity: "Ramallah",
    shippingAddress: { city: "Ramallah", street: "Smoke Street 1", name: "Access Smoke" },
    locale: "en",
  };
}

try {
  const active = await prisma.product.findFirst({
    where: { status: "ACTIVE", variants: { some: { stock: { gt: 0 } } } },
    include: { variants: { where: { stock: { gt: 0 } }, take: 1 } },
    orderBy: { slug: "asc" },
  });
  if (!active?.variants[0]) {
    throw new Error("No ACTIVE in-stock product available for smoke");
  }

  const originalStatus = active.status;
  await prisma.product.update({
    where: { id: active.id },
    data: { status: "DRAFT" },
  });

  try {
    const slugApi = await fetch(`${base}/api/products/slug/${encodeURIComponent(active.slug)}?locale=en`);
    if (slugApi.status !== 404) {
      failures.push(`draft slug API: expected 404 got ${slugApi.status}`);
    } else {
      const body = await slugApi.json().catch(() => ({}));
      if (body.variants) failures.push("draft slug API leaked variants");
    }

    const page = await fetch(`${base}/en/products/${encodeURIComponent(active.slug)}`);
    if (page.status !== 404) {
      failures.push(`draft product page: expected 404 got ${page.status}`);
    }

    const attrs = await fetch(
      `${base}/api/product-attributes?slug=${encodeURIComponent(active.slug)}&locale=en`,
    );
    if (attrs.status !== 404) {
      failures.push(`draft public attributes: expected 404 got ${attrs.status}`);
    }

    for (const quantity of [0, -1, 1.5, "1"]) {
      const res = await fetch(`${base}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(checkoutBody(active.variants[0].id, quantity)),
      });
      if (res.status !== 400) {
        failures.push(`checkout quantity ${JSON.stringify(quantity)}: expected 400 got ${res.status}`);
      }
    }

    const draftCheckout = await fetch(`${base}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(checkoutBody(active.variants[0].id, 1)),
    });
    if (draftCheckout.status !== 400) {
      failures.push(`checkout DRAFT product: expected 400 got ${draftCheckout.status}`);
    }
  } finally {
    await prisma.product.update({
      where: { id: active.id },
      data: { status: originalStatus },
    });
  }

  const restoredApi = await fetch(
    `${base}/api/products/slug/${encodeURIComponent(active.slug)}?locale=en`,
  );
  if (!restoredApi.ok) {
    failures.push(`ACTIVE slug API after restore: ${restoredApi.status}`);
  }
  const restoredPage = await fetch(`${base}/en/products/${encodeURIComponent(active.slug)}`);
  if (!restoredPage.ok) {
    failures.push(`ACTIVE product page after restore: ${restoredPage.status}`);
  }

  const order = await prisma.order.findFirst({
    orderBy: { createdAt: "desc" },
    select: { id: true, phone: true, customerName: true },
  });
  if (!order) {
    failures.push("no seeded order available for staff page checks");
  } else {
    const staffCookie = await login(SEED_STAFF_EMAIL, getSeedStaffPassword());
    const adminCookie = await login(SEED_ADMIN_EMAIL, getSeedAdminPassword());

    const staffDetail = await fetch(`${base}/en/admin/orders/${order.id}`, {
      headers: staffCookie ? { Cookie: staffCookie } : {},
      redirect: "manual",
    });
    const staffDetailHtml = await staffDetail.text();
    if (!staffDetailHtml.includes("Access denied")) {
      failures.push("staff order detail did not show Access denied");
    }
    if (order.phone && staffDetailHtml.includes(order.phone)) {
      failures.push("staff order detail leaked customer phone");
    }

    const staffPrint = await fetch(`${base}/en/admin/orders/${order.id}/print`, {
      headers: staffCookie ? { Cookie: staffCookie } : {},
      redirect: "manual",
    });
    const staffPrintHtml = await staffPrint.text();
    if (!staffPrintHtml.includes("Access denied")) {
      failures.push("staff order print did not show Access denied");
    }
    if (order.phone && staffPrintHtml.includes(order.phone)) {
      failures.push("staff order print leaked customer phone");
    }

    const adminDetail = await fetch(`${base}/en/admin/orders/${order.id}`, {
      headers: adminCookie ? { Cookie: adminCookie } : {},
      redirect: "manual",
    });
    const adminDetailHtml = await adminDetail.text();
    if (!adminDetail.ok || adminDetailHtml.includes("Access denied")) {
      failures.push(`admin order detail: ${adminDetail.status}`);
    }

    const adminPrint = await fetch(`${base}/en/admin/orders/${order.id}/print`, {
      headers: adminCookie ? { Cookie: adminCookie } : {},
      redirect: "manual",
    });
    if (!adminPrint.ok) {
      failures.push(`admin order print: ${adminPrint.status}`);
    }

    const createDenied = await fetch(`${base}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(adminCookie ? { Cookie: adminCookie } : {}),
      },
      body: JSON.stringify({
        nameEn: "Access Smoke Tee",
        nameAr: "تيشيرت فحص",
        price: 49,
        status: "DRAFT",
      }),
    });
    if (createDenied.status !== 400) {
      failures.push(`create without variants: expected 400 got ${createDenied.status}`);
    }

    const slug = `access-smoke-tee-${Date.now()}`;
    const created = await fetch(`${base}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(adminCookie ? { Cookie: adminCookie } : {}),
      },
      body: JSON.stringify({
        nameEn: "Access Smoke Tee",
        nameAr: "تيشيرت فحص",
        nameHe: "חולצת בדיקה",
        slug,
        price: 49,
        status: "DRAFT",
        variants: [
          { size: "M", color: "Black", colorHex: "#111111", stock: 3 },
          { size: "L", color: "Black", colorHex: "#111111", stock: 3 },
        ],
      }),
    });
    const createdBody = await created.json().catch(() => ({}));
    if (created.status !== 201) {
      failures.push(`create with variants: expected 201 got ${created.status}`);
    } else if (!Array.isArray(createdBody.product?.variants) || createdBody.product.variants.length !== 2) {
      failures.push("created product did not return two variants");
    } else {
      const stored = await prisma.product.findUnique({
        where: { id: createdBody.product.id },
        include: { variants: true },
      });
      if (!stored || stored.variants.length !== 2) {
        failures.push("created product variants were not stored");
      } else if (stored.variants.some((variant) => !variant.size || !variant.color)) {
        failures.push("created variants missing size or color");
      }
      await prisma.product.delete({ where: { id: createdBody.product.id } }).catch(() => {});
    }
  }
} catch (error) {
  failures.push(error instanceof Error ? error.message : String(error));
} finally {
  await prisma.$disconnect();
}

if (failures.length) {
  console.error(JSON.stringify({ failures }, null, 2));
  process.exit(1);
}
console.log("catalog-checkout-access-smoke: all checks passed");
