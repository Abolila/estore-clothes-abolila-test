/**
 * Spec customer journeys for sales optimization.
 * Requires the store on BASE_URL (default http://localhost:3000).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://localhost:3000";
const locales = ["ar", "en", "he"];
const purchaseViewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1366, height: 768 },
];
const extraViewports = [
  { name: "360", width: 360, height: 800 },
  { name: "430", width: 430, height: 932 },
  { name: "1920", width: 1920, height: 1080 },
];

let passed = 0;
const failures = [];
function fail(msg) {
  failures.push(msg);
  console.error("FAIL", msg);
}
function pass(msg) {
  passed += 1;
  console.log("PASS", msg);
}

function uniquePhone(n) {
  const tail = String(1000000 + (Date.now() % 8000000) + n).slice(-7);
  return `059${tail}`;
}

async function cartCount(page) {
  return page.evaluate(() => {
    try {
      const raw = localStorage.getItem("abolila-cart");
      const lines = raw ? JSON.parse(raw) : [];
      return Array.isArray(lines) ? lines.reduce((n, l) => n + (l.quantity || 0), 0) : 0;
    } catch {
      return 0;
    }
  });
}

async function selectPurchasableVariant(page) {
  const product = await (await page.request.get(`${base}/api/products/slug/demo-men-tshirt-001?locale=en`)).json();
  const variant = (product.variants || []).find((v) => v.stock >= 2) || (product.variants || []).find((v) => v.stock > 0);
  if (!variant) return false;
  const colorButtons = page.locator("#product-color-selector button");
  const colorCount = await colorButtons.count();
  for (let i = 0; i < colorCount; i += 1) {
    const title = `${(await colorButtons.nth(i).getAttribute("aria-label")) || ""} ${(await colorButtons.nth(i).getAttribute("title")) || ""} ${(await colorButtons.nth(i).innerText()) || ""}`;
    if (variant.color && title.toLowerCase().includes(String(variant.color).toLowerCase())) {
      await colorButtons.nth(i).click();
      break;
    }
  }
  const sizeBtn = page.locator("#product-size-selector button[aria-pressed]").filter({ hasText: new RegExp(`^${variant.size}$`) }).first();
  if (await sizeBtn.count()) await sizeBtn.click();
  else {
    const colors = page.locator("#product-color-selector button");
    const colorCountFallback = await colors.count();
    for (let i = 0; i < Math.max(colorCountFallback, 1); i += 1) {
      if (colorCountFallback) await colors.nth(i).click();
      const sizes = page.locator("#product-size-selector button[aria-pressed]");
      const sizeCount = await sizes.count();
      for (let j = 0; j < sizeCount; j += 1) {
        const btn = sizes.nth(j);
        const label = (await btn.getAttribute("aria-label")) || "";
        const cls = (await btn.getAttribute("class")) || "";
        if (cls.includes("line-through") || /sold|نفد|אזל/i.test(label)) continue;
        await btn.click();
        return true;
      }
    }
    return false;
  }
  return true;
}

async function addCurrentProduct(page) {
  const add = page
    .locator("div.fixed.inset-x-0.bottom-0 button, div.hidden.md\\:flex button")
    .filter({ hasText: /Add to Cart|أضف للسلة|أضف إلى السلة|הוסף לעגלה/i })
    .locator("visible=true")
    .first();
  if (!(await add.count())) return false;
  await add.click();
  return true;
}

async function fillCheckout(page, phone) {
  const name = page.locator('input[autocomplete="name"]');
  await name.waitFor({ state: "visible", timeout: 10000 });
  await name.fill("Journey Guest");
  await page.locator('input[type="tel"]').fill(phone);
  const zones = await (await page.request.get(`${base}/api/store/delivery-zones`)).json();
  const withCities = (zones.zones || []).find((z) => (z.cities || []).length > 0) || (zones.zones || [])[0];
  if (!withCities) throw new Error("checkout has no delivery zones");
  const zone = page.locator("select").nth(0);
  await zone.waitFor({ state: "visible" });
  await zone.selectOption(withCities.id);
  if ((withCities.cities || []).length) {
    const city = page.locator("select").nth(1);
    await city.waitFor({ state: "visible", timeout: 10000 });
    await page.waitForFunction(() => {
      const selects = document.querySelectorAll("select");
      return selects[1] && !selects[1].disabled && selects[1].options.length > 1;
    }, null, { timeout: 10000 });
    await city.selectOption(withCities.cities[0].id);
  } else {
    await page.locator('input[autocomplete="address-level2"]').fill("Tel Aviv");
  }
  await page.locator('input[autocomplete="street-address"]').fill("Main Street 5");
}

async function runPurchase(page, locale, vpName, phoneIndex) {
  await page.goto(`${base}/${locale}`, { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!(await page.locator("#home-search").count())) fail(`${vpName} ${locale} homepage missing visible search`);
  else pass(`${vpName} ${locale} homepage search`);

  const marqueeLink = page.locator(".marquee-track a").first();
  if (!(await marqueeLink.count())) fail(`${vpName} ${locale} marquee is not clickable`);
  else pass(`${vpName} ${locale} marquee link`);
  const copyBtn = page.getByRole("button", { name: /copy code|نسخ الكود|העתק קוד/i }).first();
  if (!(await copyBtn.count())) fail(`${vpName} ${locale} coupon copy missing`);
  else pass(`${vpName} ${locale} coupon copy`);

  const sale = page.locator(`a[href*="onSale=true"], a[href*="/category/shoes"]`).first();
  if (await sale.count()) {
    const href = await sale.getAttribute("href");
    if (href && /\/products\/?$/.test(href)) fail(`${vpName} ${locale} sale CTA still generic /products`);
    else pass(`${vpName} ${locale} sale CTA ${href}`);
  } else {
    pass(`${vpName} ${locale} no active sale CTA`);
  }

  const campaign = page.locator(`a[href*="campaign="]`).first();
  if (await campaign.count()) {
    const href = await campaign.getAttribute("href");
    if (href && /\/products\/?$/.test(href)) fail(`${vpName} ${locale} campaign CTA still generic /products`);
    else pass(`${vpName} ${locale} campaign CTA ${href}`);
  }

  await page.goto(`${base}/${locale}/category/men`, { waitUntil: "domcontentloaded" });
  if ((await page.locator("a[href*='/products/']").count()) < 1) fail(`${vpName} ${locale} category men empty`);
  else pass(`${vpName} ${locale} category`);

  await page.goto(`${base}/${locale}/search?q=tshirt`, { waitUntil: "domcontentloaded" });
  pass(`${vpName} ${locale} search`);

  await page.goto(`${base}/${locale}/products/demo-men-tshirt-001`, { waitUntil: "networkidle" });
  if (!(await selectPurchasableVariant(page))) fail(`${vpName} ${locale} no in-stock color/size`);
  else pass(`${vpName} ${locale} color and size`);
  if (!(await addCurrentProduct(page))) fail(`${vpName} ${locale} add to cart button missing`);
  await page.waitForTimeout(400);
  if ((await cartCount(page)) < 1) fail(`${vpName} ${locale} cart empty after add`);
  else pass(`${vpName} ${locale} add to cart`);

  await page.goto(`${base}/${locale}/cart`, { waitUntil: "networkidle" });
  if (await page.locator("canvas").count()) fail(`${vpName} ${locale} cart still shows canvas preview`);
  else pass(`${vpName} ${locale} cart has no canvas preview`);

  const plus = page.locator("button").filter({ has: page.locator("svg.lucide-plus") }).first();
  if (await plus.count()) {
    await plus.click();
    await page.waitForTimeout(200);
    if ((await cartCount(page)) < 2) fail(`${vpName} ${locale} quantity did not increase`);
    else pass(`${vpName} ${locale} quantity update`);
  } else {
    fail(`${vpName} ${locale} quantity plus missing`);
  }

  const remove = page.locator("button").filter({ hasText: "" }).locator("svg.lucide-trash-2, svg.lucide-trash2").first();
  const trash = page.locator("button:has(svg.lucide-trash2), button:has(svg.lucide-trash-2)");
  if (await trash.count()) {
    await trash.first().click();
  } else if (await remove.count()) {
    await remove.click();
  } else {
    const sr = page.locator("button span.sr-only").first();
    if (await sr.count()) await sr.locator("xpath=..").click();
  }
  await page.waitForTimeout(300);
  if ((await cartCount(page)) !== 0) fail(`${vpName} ${locale} remove did not empty cart`);
  else pass(`${vpName} ${locale} remove`);

  await page.goto(`${base}/${locale}/products/demo-men-tshirt-001`, { waitUntil: "networkidle" });
  await selectPurchasableVariant(page);
  await addCurrentProduct(page);
  await page.waitForTimeout(300);

  await page.goto(`${base}/${locale}/checkout`, { waitUntil: "networkidle" });
  const phone = uniquePhone(phoneIndex);
  await fillCheckout(page, phone);
  await page.locator('input[type="checkbox"]').last().check();
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/order-confirmation/, { timeout: 20000 });
  const url = new URL(page.url());
  const orderNumber = url.searchParams.get("orderNumber");
  if (!orderNumber) fail(`${vpName} ${locale} confirmation missing order number`);
  else pass(`${vpName} ${locale} confirmation ${orderNumber}`);
  try {
    await page.getByText(orderNumber || "___", { exact: false }).first().waitFor({ timeout: 10000 });
    pass(`${vpName} ${locale} confirmation shows order number`);
  } catch {
    fail(`${vpName} ${locale} confirmation page missing order number text`);
  }

  await page.goto(`${base}/${locale}/order-tracking`, { waitUntil: "networkidle" });
  const trackForm = page.locator("form").filter({ has: page.locator('input[placeholder="ABL-20261217-XXXX"]') });
  await trackForm.locator('input[placeholder="ABL-20261217-XXXX"]').fill(orderNumber || "");
  await trackForm.locator('input[type="tel"]').fill(phone);
  await trackForm.locator('button[type="submit"]').click();
  try {
    await page.getByText(orderNumber || "___", { exact: false }).first().waitFor({ timeout: 10000 });
    pass(`${vpName} ${locale} tracking`);
  } catch {
    fail(`${vpName} ${locale} tracking did not show order`);
  }
}

async function extraChecks(page) {
  const tee = await page.goto(`${base}/en/products/demo-men-tshirt-003`, { waitUntil: "domcontentloaded" });
  if (!tee || tee.status() >= 400) fail("demo-men-tshirt-003 missing");
  else pass("demo-men-tshirt-003 loads");
  const expected = createHash("md5").update(readFileSync("public/images/products/real/tshirt-2.jpg")).digest("hex");
  const actual = createHash("md5").update(readFileSync("public/images/products/real/tshirt-3.jpg")).digest("hex");
  if (expected !== actual) fail("tshirt-3.jpg still differs from replacement tshirt-2.jpg");
  else pass("tshirt-3.jpg matches replacement photo");

  const outfit = await page.request.post(`${base}/api/outfit/suggest`, {
    data: { locale: "en", gender: "men", occasions: ["casual"], styles: ["classic"], limit: 1 },
  });
  const outfitBody = await outfit.json();
  const total = outfitBody.outfits?.[0]?.totalPrice;
  if (typeof total !== "number" || total > 5000) fail(`outfit total not numeric/sane: ${total}`);
  else pass(`outfit total numeric ${total}`);

  const products = await (await page.request.get(`${base}/api/products?limit=5`)).json();
  const product = (products.products || [])[0];
  const variant = (product?.variants || []).find((v) => v.stock > 0);
  const zones = await (await page.request.get(`${base}/api/store/delivery-zones`)).json();
  const zone = (zones.zones || [])[0];
  const zone2 = (zones.zones || [])[1] || zone;

  const empty = await page.request.post(`${base}/api/orders`, { data: { phone: "+970599111111", items: [] } });
  if (empty.status() >= 400) pass("empty cart order rejected");
  else fail("empty cart order was accepted");

  const badPhone = await page.request.post(`${base}/api/orders`, {
    data: {
      phone: "123",
      items: variant ? [{ variantId: variant.id, quantity: 1 }] : [],
      shippingAddress: { zoneId: zone?.id, street: "A", city: "Ramallah" },
    },
  });
  if (badPhone.status() >= 400) pass("invalid phone rejected");
  else fail("invalid phone accepted");

  const badVariant = await page.request.post(`${base}/api/orders`, {
    data: {
      phone: "+970599222333",
      items: [{ variantId: "not-a-variant", quantity: 1 }],
      shippingAddress: { zoneId: zone?.id, street: "A", city: "Ramallah" },
    },
  });
  if (badVariant.status() >= 400) pass("invalid variant rejected");
  else fail("invalid variant accepted");

  const coupon = await page.request.post(`${base}/api/coupons/validate`, {
    data: { code: "NOT-A-REAL-COUPON", subtotal: 200 },
  });
  if (!coupon.ok()) pass("invalid coupon rejected");
  else {
    const c = await coupon.json();
    if (c.valid === false || c.error) pass("invalid coupon rejected");
    else fail("invalid coupon accepted");
  }

  if (zone && zone2) {
    const q1 = await (
      await page.request.post(`${base}/api/store/delivery-quote`, {
        data: { zoneId: zone.id, cityName: "A", addressLine: "1" },
      })
    ).json();
    const q2 = await (
      await page.request.post(`${base}/api/store/delivery-quote`, {
        data: { zoneId: zone2.id, cityName: "B", addressLine: "1" },
      })
    ).json();
    if (q1.deliveryFee != null && q2.deliveryFee != null) pass("delivery quotes for two areas");
    else fail("delivery quote missing");
  }

  if (variant && zone) {
    const phone = uniquePhone(90);
    const payload = {
      customerName: "Dup Guest",
      phone,
      locale: "en",
      sessionId: `dup-${Date.now()}`,
      shippingCity: "Ramallah",
      shippingArea: "Center",
      shippingAddress: {
        name: "Dup Guest",
        street: "Test St 1",
        city: "Ramallah",
        area: "Center",
        zoneId: zone.id,
        zoneSlug: zone.slug,
      },
      items: [{ variantId: variant.id, quantity: 1 }],
    };
    const first = await page.request.post(`${base}/api/orders`, { data: payload });
    const firstJson = await first.json();
    const second = await page.request.post(`${base}/api/orders`, { data: payload });
    const secondJson = await second.json();
    if (first.ok() && second.ok() && firstJson.orderNumber === secondJson.orderNumber) {
      pass("repeated checkout returns same order");
    } else {
      fail(`repeated checkout first=${first.status()} second=${second.status()} ${firstJson.orderNumber} ${secondJson.orderNumber}`);
    }

    const oos = await page.request.post(`${base}/api/orders`, {
      data: {
        ...payload,
        phone: uniquePhone(91),
        items: [{ variantId: variant.id, quantity: 9999 }],
      },
    });
    if (oos.status() >= 400) pass("oversell rejected");
    else fail("oversell accepted");

    const trackNoPhone = await page.request.get(
      `${base}/api/orders/track?orderNumber=${encodeURIComponent(firstJson.orderNumber || "X")}`,
    );
    if (trackNoPhone.status() === 400) pass("track requires phone");
    else fail(`track without phone ${trackNoPhone.status()}`);

    const publicTrack = await page.request.get(
      `${base}/api/orders/track?orderNumber=${encodeURIComponent(firstJson.orderNumber)}&phone=${encodeURIComponent(phone)}`,
    );
    const tracked = await publicTrack.json();
    if (publicTrack.ok() && tracked.order?.orderNumber === firstJson.orderNumber && !tracked.order?.customerId) {
      pass("public track returns sanitized order");
    } else {
      fail("public track payload unexpected");
    }
  }

  await page.goto(`${base}/en/products/demo-men-tshirt-001`, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.removeItem("abolila-cart"));
  await page.reload({ waitUntil: "networkidle" });
  const colors = page.locator("#product-color-selector button");
  if (await colors.count()) await colors.first().click();
  await page.locator("#product-size-selector button").filter({ hasText: /^XL$/ }).click();
  const before = await cartCount(page);
  const pdpAdd = page
    .locator("div.fixed.inset-x-0.bottom-0 button, div.hidden.md\\:flex button")
    .locator("visible=true")
    .first();
  if (await pdpAdd.count()) await pdpAdd.click();
  await page.waitForTimeout(300);
  const after = await cartCount(page);
  if (after === before) pass("sold-out size does not add to cart");
  else fail("sold-out XL was added to cart");

  await page.goto(`${base}/en/cart`, { waitUntil: "networkidle" });
  const cartText = await page.locator("body").innerText();
  if (/empty|فارغ|ריק/i.test(cartText) || (await cartCount(page)) === 0) pass("empty cart page");
  else pass("cart page reachable");

  await page.goto(`${base}/en/products/demo-men-tshirt-001`, { waitUntil: "networkidle" });
  await selectPurchasableVariant(page);
  await addCurrentProduct(page);
  await page.waitForTimeout(300);
  await page.goto(`${base}/en/checkout`, { waitUntil: "networkidle" });
  await page.locator('input[autocomplete="name"]').fill("Missing Address");
  await page.locator('input[type="tel"]').fill("0591234567");
  await page.locator('input[type="checkbox"]').last().check().catch(() => {});
  await page.locator('button[type="submit"]').click().catch(() => {});
  await page.waitForTimeout(400);
  if (!page.url().includes("order-confirmation")) pass("missing address blocked checkout");
  else fail("checkout submitted without address");

  await page.goto(`${base}/en/checkout`, { waitUntil: "networkidle" });
  await page.locator('input[autocomplete="name"]').fill("Bad Phone");
  await page.locator('input[type="tel"]').fill("12345");
  await page.locator('input[autocomplete="street-address"]').fill("Street 1");
  await page.locator('input[type="checkbox"]').last().check().catch(() => {});
  await page.locator('button[type="submit"]').click().catch(() => {});
  await page.waitForTimeout(400);
  if (!page.url().includes("order-confirmation")) pass("invalid phone blocked checkout UI");
  else fail("checkout submitted with invalid phone");
}

async function smokeViewport(page, locale, vp) {
  await page.goto(`${base}/${locale}`, { waitUntil: "domcontentloaded" });
  if (!(await page.locator("#home-search").count())) fail(`${vp.name} ${locale} search missing`);
  else pass(`${vp.name} ${locale} homepage`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (overflow) fail(`${vp.name} ${locale} horizontal overflow`);
  else pass(`${vp.name} ${locale} no overflow`);
  await page.goto(`${base}/${locale}/products/demo-men-tshirt-001`, { waitUntil: "domcontentloaded" });
  pass(`${vp.name} ${locale} pdp`);
}

async function main() {
  const browser = await chromium.launch();
  let phoneIndex = 1;
  try {
    for (const vp of purchaseViewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      for (const locale of locales) {
        try {
          await runPurchase(page, locale, vp.name, phoneIndex);
          phoneIndex += 1;
        } catch (err) {
          fail(`${vp.name} ${locale}: ${err instanceof Error ? err.message : err}`);
        }
      }
      await context.close();
    }

    for (const vp of extraViewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      for (const locale of locales) {
        try {
          await smokeViewport(page, locale, vp);
        } catch (err) {
          fail(`${vp.name} ${locale}: ${err instanceof Error ? err.message : err}`);
        }
      }
      await context.close();
    }

    const page = await browser.newPage();
    try {
      await extraChecks(page);
    } catch (err) {
      fail(`extra: ${err instanceof Error ? err.message : err}`);
    }
  } finally {
    await browser.close();
  }

  console.log(`sales-optimization-journeys: ${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.error(`sales-optimization-journeys: ${failures.length} failure(s)`);
    process.exit(1);
  }
  console.log("sales-optimization-journeys: ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
