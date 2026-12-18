/**
 * Generates local monochrome-studio SVG product/lookbook images from src/config/store.config.ts.
 * Offline, deterministic. Run: pnpm images:demo   (output: public/images/products, public/images/lookbook)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  demoProducts,
  mediaStyles,
  palette,
  type PatternKey,
  type ShapeKey,
} from "../src/config/store.config";

const W = 400,
  H = 500;
const INK = palette.ink;

const SHAPES: Record<ShapeKey, (c: string) => string> = {
  tshirt: (c) =>
    `<path d="M120 90 L160 70 Q200 105 240 70 L280 90 L345 155 L305 195 L280 172 L280 400 L120 400 L120 172 L95 195 L55 155 Z" fill="${c}"/>`,
  shirt: (c) =>
    `<path d="M120 90 L160 70 L200 130 L240 70 L280 90 L345 155 L305 195 L280 172 L280 400 L120 400 L120 172 L95 195 L55 155 Z" fill="${c}"/><path d="M200 130 V400" stroke="${INK}" stroke-opacity=".35" stroke-width="2" fill="none"/><g fill="${INK}" fill-opacity=".4"><circle cx="200" cy="190" r="3"/><circle cx="200" cy="250" r="3"/><circle cx="200" cy="310" r="3"/></g>`,
  hoodie: (c) =>
    `<path d="M110 120 L160 85 Q200 120 240 85 L290 120 L352 305 L312 320 L280 210 L280 410 L120 410 L120 210 L88 320 L48 305 Z" fill="${c}"/><path d="M150 90 Q200 10 250 90 Q200 135 150 90Z" fill="${c}" stroke="${INK}" stroke-width="4"/><path d="M200 130 V410" stroke="${INK}" stroke-opacity=".4" stroke-width="3"/><path d="M135 330 H265" stroke="${INK}" stroke-opacity=".25" stroke-width="3"/>`,
  jacket: (c) =>
    `<path d="M105 110 L160 80 L200 120 L240 80 L295 110 L355 320 L312 335 L280 215 L280 420 L120 420 L120 215 L88 335 L45 320 Z" fill="${c}"/><path d="M200 120 V420" stroke="${INK}" stroke-opacity=".5" stroke-width="3"/><path d="M135 330 H175 M225 330 H265" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/>`,
  trousers: (c) =>
    `<path d="M130 60 L270 60 L292 445 L216 445 L200 175 L184 445 L108 445 Z" fill="${c}"/><path d="M130 85 H270" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/>`,
  jeans: (c) =>
    `<path d="M128 55 L272 55 L298 450 L214 450 L200 170 L186 450 L102 450 Z" fill="${c}"/><path d="M128 90 H272" stroke="${INK}" stroke-opacity=".4" stroke-width="3"/><path d="M148 90 L140 450 M252 90 L260 450" stroke="${INK}" stroke-opacity=".2" stroke-width="2"/><path d="M200 170 V450" stroke="${INK}" stroke-opacity=".45" stroke-width="2"/><g fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="2"><path d="M155 210 Q200 230 245 210"/><path d="M160 320 Q200 340 240 320"/></g>`,
  shorts: (c) =>
    `<path d="M125 70 L275 70 L295 290 L210 290 L200 140 L190 290 L105 290 Z" fill="${c}"/><path d="M125 100 H275" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/><path d="M200 140 V290" stroke="${INK}" stroke-opacity=".3" stroke-width="2"/>`,
  dress: (c) =>
    `<path d="M168 55 L186 55 L200 100 L214 55 L232 55 L245 170 L335 435 L65 435 L155 170 Z" fill="${c}"/><path d="M155 170 H245" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/>`,
  abaya: (c) =>
    `<path d="M155 50 L185 50 L200 95 L215 50 L245 50 L270 160 L350 455 L50 455 L130 160 Z" fill="${c}"/><path d="M130 160 H270" stroke="${INK}" stroke-opacity=".3" stroke-width="3"/><path d="M200 95 V455" stroke="${INK}" stroke-opacity=".2" stroke-width="2"/><path d="M95 280 Q200 310 305 280" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="2"/>`,
  skirt: (c) =>
    `<path d="M138 100 L262 100 L335 425 L65 425 Z" fill="${c}"/><path d="M138 125 H262" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/><path d="M170 125 L140 425 M200 125 V425 M230 125 L260 425" stroke="${INK}" stroke-opacity=".18" stroke-width="2"/>`,
  sneaker: (c) =>
    `<path d="M55 330 L55 275 Q55 250 85 250 L150 250 Q190 305 250 305 Q330 305 352 335 L352 365 L55 365 Z" fill="${c}"/><rect x="50" y="360" width="308" height="24" rx="12" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M160 268 L178 286 M185 262 L203 280 M210 262 L228 280" stroke="${INK}" stroke-opacity=".5" stroke-width="3"/>`,
  boot: (c) =>
    `<path d="M120 110 L225 110 L225 265 Q330 285 352 340 L352 380 L120 380 Z" fill="${c}"/><rect x="115" y="375" width="245" height="26" rx="6" fill="${INK}"/><path d="M120 150 H225" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>`,
  sandal: (c) =>
    `<path d="M70 340 L90 300 Q140 270 200 275 Q280 280 330 310 L345 350 L70 365 Z" fill="${c}"/><path d="M110 305 Q200 250 290 305" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M130 320 Q200 290 270 320" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="6" stroke-linecap="round"/><rect x="60" y="355" width="295" height="18" rx="8" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  loafer: (c) =>
    `<path d="M60 320 Q60 270 110 255 L230 255 Q310 255 345 300 L350 350 L60 350 Z" fill="${c}"/><path d="M140 255 Q200 290 260 255" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width="5"/><ellipse cx="200" cy="275" rx="28" ry="10" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="3"/><rect x="55" y="345" width="300" height="20" rx="8" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  cap: (c) =>
    `<path d="M90 285 Q90 160 200 160 Q310 160 310 285 Z" fill="${c}"/><path d="M296 272 Q385 282 385 308 Q330 314 290 296 Z" fill="${c}" stroke="${INK}" stroke-width="4"/><circle cx="200" cy="163" r="7" fill="${INK}" fill-opacity=".5"/>`,
  bag: (c) =>
    `<path d="M150 195 Q150 85 200 85 Q250 85 250 195" fill="none" stroke="${INK}" stroke-width="7"/><path d="M108 190 L292 190 L312 425 L88 425 Z" fill="${c}"/><path d="M108 235 H292" stroke="${INK}" stroke-opacity=".25" stroke-width="3"/>`,
};

function patternOverlay(pattern: PatternKey, accent: string): string {
  if (pattern === "stripes") {
    return `<g opacity=".28" stroke="${accent}" stroke-width="6">${Array.from({ length: 14 }, (_, i) => `<line x1="${40 + i * 28}" y1="40" x2="${-20 + i * 28}" y2="460"/>`).join("")}</g>`;
  }
  if (pattern === "dots") {
    let dots = "";
    for (let y = 80; y < 420; y += 36)
      for (let x = 70; x < 340; x += 36)
        dots += `<circle cx="${x + ((y / 36) % 2) * 12}" cy="${y}" r="4"/>`;
    return `<g fill="${accent}" opacity=".3">${dots}</g>`;
  }
  if (pattern === "texture") {
    return `<g opacity=".2" stroke="${accent}" stroke-width="1.5">${Array.from({ length: 18 }, (_, i) => `<path d="M50 ${70 + i * 22} Q200 ${55 + i * 22} 350 ${70 + i * 22}"/>`).join("")}</g>`;
  }
  return "";
}

function trimAccent(shape: ShapeKey, accent: string): string {
  if (shape === "jacket" || shape === "hoodie")
    return `<path d="M145 200 H255" stroke="${accent}" stroke-opacity=".55" stroke-width="4"/>`;
  if (shape === "sneaker" || shape === "loafer")
    return `<circle cx="320" cy="320" r="8" fill="${accent}" fill-opacity=".7"/>`;
  if (shape === "abaya" || shape === "dress")
    return `<path d="M175 200 H225" stroke="${accent}" stroke-opacity=".5" stroke-width="3"/>`;
  if (shape === "cap")
    return `<rect x="170" y="220" width="60" height="8" rx="2" fill="${accent}" fill-opacity=".55"/>`;
  return `<circle cx="200" cy="80" r="5" fill="${accent}" fill-opacity=".45"/>`;
}

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

function frame(inner: string, bg: "studio" | "dark" | "arches", label: string) {
  const bgDefs =
    bg === "dark"
      ? `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#111"/></linearGradient>`
      : `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fafafa"/><stop offset="1" stop-color="#d4d4d4"/></linearGradient>`;
  const arches =
    bg === "arches"
      ? `<g fill="none" stroke="#111" stroke-opacity=".18" stroke-width="3"><path d="M20 500 V230 Q20 110 110 110 Q200 110 200 230 V500"/><path d="M200 500 V230 Q200 110 290 110 Q380 110 380 230 V500"/></g>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><defs>${bgDefs}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${arches}<ellipse cx="200" cy="455" rx="120" ry="12" fill="#111" opacity=".14"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>\n`;
}

const outP = join("public", "images", "products"),
  outL = join("public", "images", "lookbook"),
  outC = join("public", "images", "categories");
mkdirSync(outP, { recursive: true });
mkdirSync(outL, { recursive: true });
mkdirSync(outC, { recursive: true });

/** Category tile art (men/women/kids/shoes/accessories) — regenerated with the catalog. */
const CATEGORY_ART: Record<string, string> = {
  men: frame(SHAPES.jacket("#F5F5F5"), "dark", "Men"),
  women: frame(SHAPES.dress("#F2EDE4"), "dark", "Women"),
  kids: frame(SHAPES.hoodie("#E8E8E8"), "dark", "Kids"),
  shoes: frame(SHAPES.sneaker("#F5F5F5"), "dark", "Shoes"),
  accessories: frame(SHAPES.bag("#CDBFA7"), "dark", "Accessories"),
};
for (const [slug, svg] of Object.entries(CATEGORY_ART)) {
  writeFileSync(join(outC, `${slug}.svg`), svg);
}

let n = 0;
for (const p of demoProducts) {
  const c1 = p.colors[0].hex;
  const c2 = (p.colors[1] ?? p.colors[0]).hex;
  const accent = (p.colors[2] ?? p.colors[0]).hex;
  const shapeFn = SHAPES[p.shape];
  const overlay = patternOverlay(p.pattern, accent);
  const trim = trimAccent(p.shape, accent);
  const body1 = `${shapeFn(c1)}${overlay}${trim}`;
  writeFileSync(join(outP, `${p.slug}-1.svg`), frame(body1, "studio", p.name.en));
  const cDark = lum(c1) > lum(c2) ? c1 : c2;
  writeFileSync(
    join(outP, `${p.slug}-2.svg`),
    frame(`${shapeFn(cDark)}${overlay}${trim}`, "dark", `${p.name.en} - alt`),
  );
  writeFileSync(
    join(outP, `${p.slug}-3.svg`),
    frame(`${shapeFn(c2)}${overlay}${trim}`, "arches", `${p.name.en} - lookbook`),
  );
  n += 3;
}

const feat = demoProducts.filter((p) => p.featured);
mediaStyles.forEach((m, i) => {
  const p = feat[i % feat.length];
  const bg = m.style === "old-city-arches" ? "arches" : m.style === "hero-loop" ? "dark" : "studio";
  writeFileSync(
    join(outL, `${m.style}.svg`),
    frame(SHAPES[p.shape](p.colors[0].hex), bg, m.style),
  );
  n++;
});
console.log(`✓ generated ${n} product/lookbook images + ${Object.keys(CATEGORY_ART).length} category tiles → ${outP}, ${outL}, ${outC}`);
