/**
 * Generates local monochrome-studio SVG product/lookbook images from src/config/store.config.ts.
 * Offline, deterministic. Run: pnpm images:demo   (output: public/images/products, public/images/lookbook)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { demoProducts, mediaStyles, palette, type ShapeKey } from "../src/config/store.config";

const W = 400, H = 500; // 1 : 1.25 ≈ catalog ratio
const INK = palette.ink;

const SHAPES: Record<ShapeKey, (c: string) => string> = {
  tshirt: (c) => `<path d="M120 90 L160 70 Q200 105 240 70 L280 90 L345 155 L305 195 L280 172 L280 400 L120 400 L120 172 L95 195 L55 155 Z" fill="${c}"/>`,
  shirt: (c) => `<path d="M120 90 L160 70 L200 130 L240 70 L280 90 L345 155 L305 195 L280 172 L280 400 L120 400 L120 172 L95 195 L55 155 Z" fill="${c}"/><path d="M200 130 V400" stroke="${INK}" stroke-opacity=".35" stroke-width="2" fill="none"/><g fill="${INK}" fill-opacity=".4"><circle cx="200" cy="190" r="3"/><circle cx="200" cy="250" r="3"/><circle cx="200" cy="310" r="3"/></g>`,
  hoodie: (c) => `<path d="M110 120 L160 85 Q200 120 240 85 L290 120 L352 305 L312 320 L280 210 L280 410 L120 410 L120 210 L88 320 L48 305 Z" fill="${c}"/><path d="M150 90 Q200 10 250 90 Q200 135 150 90Z" fill="${c}" stroke="${INK}" stroke-width="4"/><path d="M200 130 V410" stroke="${INK}" stroke-opacity=".4" stroke-width="3"/><path d="M135 330 H265" stroke="${INK}" stroke-opacity=".25" stroke-width="3"/>`,
  jacket: (c) => `<path d="M105 110 L160 80 L200 120 L240 80 L295 110 L355 320 L312 335 L280 215 L280 420 L120 420 L120 215 L88 335 L45 320 Z" fill="${c}"/><path d="M200 120 V420" stroke="${INK}" stroke-opacity=".5" stroke-width="3"/><path d="M135 330 H175 M225 330 H265" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/>`,
  trousers: (c) => `<path d="M130 60 L270 60 L292 445 L216 445 L200 175 L184 445 L108 445 Z" fill="${c}"/><path d="M130 85 H270" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/>`,
  dress: (c) => `<path d="M168 55 L186 55 L200 100 L214 55 L232 55 L245 170 L335 435 L65 435 L155 170 Z" fill="${c}"/><path d="M155 170 H245" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/>`,
  skirt: (c) => `<path d="M138 100 L262 100 L335 425 L65 425 Z" fill="${c}"/><path d="M138 125 H262" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/><path d="M170 125 L140 425 M200 125 V425 M230 125 L260 425" stroke="${INK}" stroke-opacity=".18" stroke-width="2"/>`,
  sneaker: (c) => `<path d="M55 330 L55 275 Q55 250 85 250 L150 250 Q190 305 250 305 Q330 305 352 335 L352 365 L55 365 Z" fill="${c}"/><rect x="50" y="360" width="308" height="24" rx="12" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M160 268 L178 286 M185 262 L203 280 M210 262 L228 280" stroke="${INK}" stroke-opacity=".5" stroke-width="3"/>`,
  boot: (c) => `<path d="M120 110 L225 110 L225 265 Q330 285 352 340 L352 380 L120 380 Z" fill="${c}"/><rect x="115" y="375" width="245" height="26" rx="6" fill="${INK}"/><path d="M120 150 H225" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>`,
  cap: (c) => `<path d="M90 285 Q90 160 200 160 Q310 160 310 285 Z" fill="${c}"/><path d="M296 272 Q385 282 385 308 Q330 314 290 296 Z" fill="${c}" stroke="${INK}" stroke-width="4"/><circle cx="200" cy="163" r="7" fill="${INK}" fill-opacity=".5"/>`,
  bag: (c) => `<path d="M150 195 Q150 85 200 85 Q250 85 250 195" fill="none" stroke="${INK}" stroke-width="7"/><path d="M108 190 L292 190 L312 425 L88 425 Z" fill="${c}"/><path d="M108 235 H292" stroke="${INK}" stroke-opacity=".25" stroke-width="3"/>`,
};

const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

function frame(inner: string, bg: "studio" | "dark" | "arches", label: string) {
  const bgDefs = bg === "dark"
    ? `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#111"/></linearGradient>`
    : `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fafafa"/><stop offset="1" stop-color="#d4d4d4"/></linearGradient>`;
  const arches = bg === "arches"
    ? `<g fill="none" stroke="#111" stroke-opacity=".18" stroke-width="3"><path d="M20 500 V230 Q20 110 110 110 Q200 110 200 230 V500"/><path d="M200 500 V230 Q200 110 290 110 Q380 110 380 230 V500"/></g>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><defs>${bgDefs}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${arches}<ellipse cx="200" cy="455" rx="120" ry="12" fill="#111" opacity=".14"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>\n`;
}

const outP = join("public", "images", "products"), outL = join("public", "images", "lookbook");
mkdirSync(outP, { recursive: true }); mkdirSync(outL, { recursive: true });

let n = 0;
for (const p of demoProducts) {
  const c1 = p.colors[0].hex, c2 = (p.colors[1] ?? p.colors[0]).hex;
  writeFileSync(join(outP, `${p.slug}-1.svg`), frame(SHAPES[p.shape](c1), "studio", p.name.en));
  // dark backdrop: pick the lighter of the two colors so the garment stays readable
  const cDark = lum(c1) > lum(c2) ? c1 : c2;
  writeFileSync(join(outP, `${p.slug}-2.svg`), frame(SHAPES[p.shape](cDark), "dark", `${p.name.en} - alt`));
  writeFileSync(join(outP, `${p.slug}-3.svg`), frame(SHAPES[p.shape](c2), "arches", `${p.name.en} - lookbook`));
  n += 3;
}
// Lookbook demo assets: one per configured media style, using featured products as subjects
const feat = demoProducts.filter((p) => p.featured);
mediaStyles.forEach((m, i) => {
  const p = feat[i % feat.length];
  const bg = m.style === "old-city-arches" ? "arches" : m.style === "hero-loop" ? "dark" : "studio";
  writeFileSync(join(outL, `${m.style}.svg`), frame(SHAPES[p.shape](p.colors[0].hex), bg, m.style));
  n++;
});
console.log(`✓ generated ${n} images → ${outP}, ${outL}`);
