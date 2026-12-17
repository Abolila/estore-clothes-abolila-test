export const WISHLIST_STORAGE_KEY = 'abolila_wishlist';

export function getWishlistIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(WISHLIST_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as string[]) : [];
  } catch {
    return [];
  }
}

export function isInWishlist(productId: string): boolean {
  return getWishlistIds().includes(productId);
}

export function toggleWishlist(productId: string): boolean {
  const ids = getWishlistIds();
  const exists = ids.includes(productId);
  const next = exists ? ids.filter((id) => id !== productId) : [productId, ...ids];
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next.slice(0, 100)));
  window.dispatchEvent(new Event('abolila-wishlist-updated'));
  return !exists;
}