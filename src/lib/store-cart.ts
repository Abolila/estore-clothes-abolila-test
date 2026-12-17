export type StoreCartItem = {
  productId: string
  variantId?: string
  nameAr: string
  nameEn: string
  nameHe: string
  price: number
  quantity: number
  size?: string | null
  color?: string | null
}

const KEY = 'abolila-store-cart'

export function readStoreCart(): StoreCartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as StoreCartItem[]) : []
  } catch {
    return []
  }
}

export function writeStoreCart(items: StoreCartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items))
}