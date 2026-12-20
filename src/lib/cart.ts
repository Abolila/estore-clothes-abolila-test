import { getConfiguredWhatsAppNumber } from '@/lib/whatsapp';

/** Shared cart storage (used by CartProvider and legacy addToCart helpers). */
export const CART_STORAGE_KEY = 'abolila-cart';
const LEGACY_CART_KEY = 'abolila_cart';

export interface CartLine {
  variantId: string;
  productId: string;
  productSlug: string;
  name: string;
  image: string;
  price: number;
  comparePrice?: number;
  size?: string;
  color?: string;
  colorHex?: string;
  quantity: number;
  maxStock: number;
}

type LegacyLine = {
  productId: string;
  slug?: string;
  name: string;
  price: number;
  image?: string;
  size?: string;
  color?: string;
  quantity: number;
};

function variantKey(productId: string, size?: string, color?: string) {
  return `${productId}:${size ?? ''}:${color ?? ''}`;
}

function migrateLegacy(raw: string): CartLine[] | null {
  try {
    const parsed = JSON.parse(raw) as LegacyLine[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const first = parsed[0];
    if ('variantId' in first && 'productSlug' in first) return null;
    return parsed.map((line) => ({
      variantId: variantKey(line.productId, line.size, line.color),
      productId: line.productId,
      productSlug: line.slug ?? line.productId,
      name: line.name,
      image: line.image ?? '',
      price: line.price,
      size: line.size,
      color: line.color,
      quantity: line.quantity,
      maxStock: 99,
    }));
  } catch {
    return null;
  }
}

export function getCart(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as CartLine[];
    }
    const legacy = localStorage.getItem(LEGACY_CART_KEY);
    if (legacy) {
      const migrated = migrateLegacy(legacy);
      if (migrated) {
        saveCart(migrated);
        localStorage.removeItem(LEGACY_CART_KEY);
        return migrated;
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveCart(lines: CartLine[]) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event('abolila-cart-updated'));
}

export function cartItemCount(lines: CartLine[] = getCart()): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function cartSubtotal(lines: CartLine[] = getCart()): number {
  return lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
}

export function addToCart(
  line: Omit<CartLine, 'quantity'> & { quantity?: number },
) {
  const lines = getCart();
  const qty = line.quantity ?? 1;
  const idx = lines.findIndex((l) => l.variantId === line.variantId);
  if (idx >= 0) {
    const next = Math.min(lines[idx].quantity + qty, lines[idx].maxStock);
    lines[idx].quantity = next;
  } else {
    lines.push({
      ...line,
      quantity: Math.min(qty, line.maxStock),
    });
  }
  saveCart(lines);
}

export function updateCartLine(
  variantId: string,
  patch: Partial<Pick<CartLine, 'quantity'>>,
) {
  const lines = getCart();
  const idx = lines.findIndex((l) => l.variantId === variantId);
  if (idx < 0) return;
  if (patch.quantity !== undefined) {
    if (patch.quantity <= 0) {
      lines.splice(idx, 1);
    } else {
      lines[idx].quantity = Math.min(patch.quantity, lines[idx].maxStock);
    }
  }
  saveCart(lines);
}

export function removeCartLine(variantId: string) {
  saveCart(getCart().filter((l) => l.variantId !== variantId));
}

/** Store WhatsApp digits from env/config. Empty when unset or invalid. */
export function getWhatsAppNumber(): string {
  return getConfiguredWhatsAppNumber() ?? '';
}

export function buildAbandonedCartWhatsAppUrl(
  lines: CartLine[],
  locale: string,
  messageIntro: string,
): string | null {
  const number = getWhatsAppNumber();
  if (!number) return null;
  const items = lines
    .map((l) => {
      const opts = [l.size, l.color].filter(Boolean).join(', ');
      return `• ${l.name}${opts ? ` (${opts})` : ''} x${l.quantity}`;
    })
    .join('\n');
  const text = `${messageIntro}\n\n${items}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}