export const CART_STORAGE_KEY = 'abolila_cart';

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image?: string;
  size?: string;
  color?: string;
  quantity: number;
}

export function getCart(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as CartLine[]) : [];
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

export function addToCart(line: Omit<CartLine, 'quantity'> & { quantity?: number }) {
  const lines = getCart();
  const qty = line.quantity ?? 1;
  const key = `${line.productId}:${line.size ?? ''}:${line.color ?? ''}`;
  const idx = lines.findIndex(
    (l) => `${l.productId}:${l.size ?? ''}:${l.color ?? ''}` === key
  );
  if (idx >= 0) {
    lines[idx].quantity += qty;
  } else {
    lines.push({ ...line, quantity: qty });
  }
  saveCart(lines);
}

export function updateCartLine(
  index: number,
  patch: Partial<Pick<CartLine, 'quantity'>>
) {
  const lines = getCart();
  if (!lines[index]) return;
  if (patch.quantity !== undefined) {
    if (patch.quantity <= 0) {
      lines.splice(index, 1);
    } else {
      lines[index].quantity = patch.quantity;
    }
  }
  saveCart(lines);
}

export function removeCartLine(index: number) {
  const lines = getCart();
  lines.splice(index, 1);
  saveCart(lines);
}

/** Store WhatsApp (Palestine format, no +). Override via NEXT_PUBLIC_WHATSAPP_NUMBER */
export function getWhatsAppNumber(): string {
  return process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '970599000000';
}

export function buildAbandonedCartWhatsAppUrl(
  lines: CartLine[],
  locale: string,
  messageIntro: string
): string {
  const items = lines
    .map((l) => {
      const opts = [l.size, l.color].filter(Boolean).join(', ');
      return `• ${l.name}${opts ? ` (${opts})` : ''} x${l.quantity}`;
    })
    .join('\n');
  const text = `${messageIntro}\n\n${items}`;
  return `https://wa.me/${getWhatsAppNumber()}?text=${encodeURIComponent(text)}`;
}