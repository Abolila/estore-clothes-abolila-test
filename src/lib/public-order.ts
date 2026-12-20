/** Public order payload for tracking / confirmation. Never include internal notes or admin fields. */

type TrackItem = {
  id: string;
  quantity: number;
  price: unknown;
  variant: {
    size: string | null;
    color: string | null;
    product: {
      translations: Array<{ locale: string; name: string }>;
    };
  };
};

type TrackOrder = {
  id: string;
  orderNumber: string;
  status: string;
  phone: string;
  subtotal: unknown;
  shipping: unknown;
  discount?: unknown;
  giftWrap?: unknown;
  taxAmount?: unknown;
  total: unknown;
  shippingAddress: unknown;
  shippingCity?: string | null;
  customerName?: string | null;
  items: TrackItem[];
  createdAt: Date | string;
  trackingNumber?: string | null;
  expectedDeliveryDate?: Date | string | null;
  deliveredAt?: Date | string | null;
  paymentMethod?: string | null;
};

function publicShippingAddress(
  raw: unknown,
  shippingCity?: string | null,
  customerName?: string | null,
) {
  const addr =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const cityName = String(
    addr.cityName || addr.city || shippingCity || "",
  ).trim();
  return {
    name: String(addr.name || customerName || ""),
    zoneName: String(addr.zoneName || addr.zone || ""),
    cityName,
    address: String(addr.address || addr.street || addr.area || ""),
    notes: addr.notes ? String(addr.notes) : undefined,
  };
}

export function toPublicOrder(order: TrackOrder) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    phone: order.phone,
    subtotal: Number(order.subtotal),
    shipping: Number(order.shipping),
    discount: order.discount != null ? Number(order.discount) : 0,
    giftWrap: order.giftWrap != null ? Number(order.giftWrap) : 0,
    taxAmount: order.taxAmount != null ? Number(order.taxAmount) : 0,
    total: Number(order.total),
    shippingAddress: publicShippingAddress(
      order.shippingAddress,
      order.shippingCity,
      order.customerName,
    ),
    paymentMethod: order.paymentMethod || "COD",
    trackingNumber: order.trackingNumber || null,
    expectedDeliveryDate: order.expectedDeliveryDate
      ? new Date(order.expectedDeliveryDate).toISOString()
      : null,
    deliveredAt: order.deliveredAt ? new Date(order.deliveredAt).toISOString() : null,
    items: order.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      price: Number(item.price),
      variant: {
        size: item.variant.size,
        color: item.variant.color,
        product: {
          translations: item.variant.product.translations,
        },
      },
    })),
    createdAt:
      order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt),
  };
}
