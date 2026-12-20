/**
 * Royalty-free product photo library (Unsplash) for the demo catalog + lookbook.
 * Photos are downloaded into public/images by `pnpm images:photos`.
 * Seeds reference local paths so the storefront does not hotlink at runtime.
 */
import type { ShapeKey } from "./store.config";

/** Validated Unsplash photo ids (images.unsplash.com/photo-{id}) — garments/shoes, simple/studio backgrounds. */
export const SHAPE_PHOTO_IDS: Record<ShapeKey, string[]> = {
  tshirt: [
    "1521572163474-6864f9cf17ab",
    "1581655353564-df123a1eb820",
    "1581655353564-df123a1eb820",
  ],
  shirt: [
    "1596755094514-f87e34085b2c",
    "1602810318383-e386cc2a3ccf",
    "1621184455862-c163dfb30e0f",
  ],
  hoodie: [
    "1556821840-3a63f95609a7",
    "1556906781-9a412961c28c",
    "1503342217505-b0a15ec3261c",
  ],
  jacket: [
    "1551028719-00167b16eac5",
    "1544022613-e87ca75a784a",
    "1591047139829-d91aecb6caea",
  ],
  trousers: [
    "1594938298603-c8148c4dae35",
    "1552374196-1ab2a1c593e8",
    "1541099649105-f69ad21f3246",
  ],
  jeans: [
    "1542272604-787c3835535d",
    "1604176354204-9268737828e4",
    "1541099649105-f69ad21f3246",
  ],
  shorts: [
    "1591195853828-11db59a44f6b",
    "1552902865-b72c031ac5ea",
    "1515886657613-9f3515b0c78f",
  ],
  dress: [
    "1595777457583-95e059d581b8",
    "1566174053879-31528523f8ae",
    "1496747611176-843222e1e57c",
  ],
  abaya: [
    "1585487000160-6ebcfceb0d03",
    "1515372039744-b8f02a3ae446",
    "1612336307429-8a898d10e223",
  ],
  skirt: [
    "1558171813-4c088753af8f",
    "1564257631407-4deb1f99d992",
    "1483985988355-763728e1935b",
  ],
  sneaker: [
    "1542291026-7eec264c27ff",
    "1460353581641-37baddab0fa2",
    "1606107557195-0e29a4b5b4aa",
  ],
  boot: [
    "1608256246200-53e635b5b65f",
    "1608256246200-53e635b5b65f",
    "1608256246200-53e635b5b65f",
  ],
  sandal: [
    "1560343090-f0409e92791a",
    "1552346154-21d32810aba3",
    "1560769629-975ec94e6a86",
  ],
  loafer: [
    "1533867617858-e7b97e060509",
    "1614252369475-531eba835eb1",
    "1543163521-1bf539c55dd2",
  ],
  cap: [
    "1588850561407-ed78c282e89b",
    "1521369909029-2afed882baee",
    "1578587018452-892bacefd3f2",
  ],
  bag: [
    "1548036328-c9fa89d128fa",
    "1553062407-98eeb64c6a62",
    "1566150905458-1bf1fc113f0d",
  ],
};

/** Lookbook / media style → Unsplash photo ids. */
export const LOOKBOOK_PHOTO_IDS: Record<string, string> = {
  "white-studio": "1441986300917-64674bd600d8",
  "old-city-arches": "1490481651871-ab68de25d43d",
  "flat-lay": "1558171813-4c088753af8f",
  "hero-loop": "1469334031218-e382a71b716b",
};

export const PHOTO_QUERY = "w=800&h=1000&fit=crop&q=80&auto=format";

export function unsplashUrl(photoId: string): string {
  return `https://images.unsplash.com/photo-${photoId}?${PHOTO_QUERY}`;
}

export function localProductPhotoPath(shape: ShapeKey, index: number): string {
  const ids = SHAPE_PHOTO_IDS[shape];
  const slot = ((index % ids.length) + ids.length) % ids.length;
  return `/images/products/real/${shape}-${slot + 1}.jpg`;
}

/** Three gallery URLs for a demo product (rotates within the shape pool). */
export function demoProductImageUrls(
  shape: ShapeKey,
  productIndex = 0,
): [string, string, string] {
  const n = SHAPE_PHOTO_IDS[shape].length;
  const base = ((productIndex % n) + n) % n;
  return [
    localProductPhotoPath(shape, base),
    localProductPhotoPath(shape, base + 1),
    localProductPhotoPath(shape, base + 2),
  ];
}

export function localLookbookPath(style: string): string {
  return `/images/lookbook/real/${style}.jpg`;
}
