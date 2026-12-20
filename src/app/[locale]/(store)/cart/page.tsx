"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ShoppingBag, Trash2, Plus, Minus, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/utils";
import { deliveryZones, getZoneName } from "@/lib/delivery-zones";
import CartAnglePreview from "@/components/viewer/CartAnglePreview";

export default function CartPage() {
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations();
  const { items, itemCount, subtotal, removeItem, updateQuantity } = useCart();
  const isRTL = locale === "ar" || locale === "he";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const defaultZone = deliveryZones[0];
  const shipping = defaultZone.shippingCost;
  const total = subtotal + shipping;

  if (items.length === 0) {
    return (
      <div className="container-store py-16">
        <div className="mx-auto max-w-md text-center">
          <ShoppingBag className="mx-auto mb-4 h-16 w-16 text-gray-300" />
          <h1 className="mb-2 text-fib-xl font-bold">{t("cart.title")}</h1>
          <p className="mb-8 text-gray-500">{t("cart.empty")}</p>
          <Link href={`/${locale}/products`}>
            <Button className="gap-2">
              {t("cart.continueShopping")}
              <Arrow className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-store py-8">
      <h1 className="mb-8 text-fib-xl font-bold">{t("cart.title")}</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CartAnglePreview items={items} locale={locale} />
          <Card>
            <CardContent className="divide-y p-0">
              {items.map((item) => (
                <div key={item.variantId} className="flex gap-4 p-4">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded bg-gray-100">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ShoppingBag className="h-8 w-8 text-gray-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <Link
                        href={`/${locale}/products/${item.productSlug}`}
                        className="font-medium hover:underline"
                      >
                        {item.name}
                      </Link>
                      <p className="text-sm text-gray-500">
                        {item.size && `${t("product.size")}: ${item.size}`}
                        {item.size && item.color && " | "}
                        {item.color && (
                          <span className="inline-flex items-center gap-1">
                            {t("product.color")}:{" "}
                            {item.colorHex && (
                              <span
                                className="inline-block h-3 w-3 rounded-full border"
                                style={{ backgroundColor: item.colorHex }}
                              />
                            )}
                            {item.color}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.maxStock}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="text-end">
                        <span className="font-bold">
                          {formatPrice(item.price * item.quantity, locale)}
                        </span>
                        {item.quantity > 1 && (
                          <p className="text-xs text-gray-500">
                            {formatPrice(item.price, locale)} ×{item.quantity}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-gray-400 hover:text-red-500"
                    onClick={() => removeItem(item.variantId)}
                  >
                    <Trash2 className="h-5 w-5" />
                    <span className="sr-only">{t("cart.remove")}</span>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="mt-4">
            <Link href={`/${locale}/products`}>
              <Button variant="outline" className="gap-2">
                <Arrow className="h-4 w-4 rotate-180" />
                {t("cart.continueShopping")}
              </Button>
            </Link>
          </div>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardContent className="p-6">
              <h2 className="mb-4 text-lg font-semibold">
                {locale === "ar"
                  ? "ملخص السلة"
                  : locale === "he"
                  ? "סיכום עגלה"
                  : "Cart Summary"}
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t("cart.subtotal")} ({itemCount}{" "}
                    {locale === "ar"
                      ? "منتجات"
                      : locale === "he"
                      ? "פריטים"
                      : "items"}
                    )
                  </span>
                  <span>{formatPrice(subtotal, locale)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t("cart.shipping")} ({getZoneName(defaultZone, locale)})
                  </span>
                  <span>{formatPrice(shipping, locale)}</span>
                </div>
                <p className="text-xs text-gray-500">
                  {locale === "ar"
                    ? "يمكن تغيير منطقة التوصيل عند إتمام الطلب"
                    : locale === "he"
                    ? "ניתן לשנות את אזור המשלוח בעת ההזמנה"
                    : "You can change the delivery zone at checkout"}
                </p>
                <div className="border-t pt-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span>{t("cart.total")}</span>
                    <span>{formatPrice(total, locale)}</span>
                  </div>
                </div>
              </div>

              <Link href={`/${locale}/checkout`} className="mt-6 block">
                <Button size="lg" className="w-full gap-2 text-base">
                  {t("cart.checkout")}
                  <Arrow className="h-5 w-5" />
                </Button>
              </Link>

              <div className="mt-4 rounded-lg bg-gray-100 p-3 text-center">
                <p className="text-sm font-medium text-gray-900">
                  {locale === "ar"
                    ? "💵 الدفع عند الاستلام - بدون مخاطر!"
                    : locale === "he"
                    ? "💵 תשלום במזומן במשלוח - ללא סיכון!"
                    : "💵 Cash on Delivery - No risk!"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
