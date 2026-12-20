"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Search,
  Package,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  MapPin,
  Phone,
  Calendar,
  ShoppingBag,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { localizeCatalogTerm } from "@/config/store.config";

interface OrderDetails {
  id: string;
  orderNumber: string;
  status: string;
  phone: string;
  subtotal: number;
  shipping: number;
  discount?: number;
  taxAmount?: number;
  total: number;
  shippingAddress: {
    name: string;
    zoneName: string;
    cityName: string;
    address: string;
    notes?: string;
  };
  items: Array<{
    id: string;
    quantity: number;
    price: number;
    variant: {
      size?: string;
      color?: string;
      product: {
        translations: Array<{
          locale: string;
          name: string;
        }>;
      };
    };
  }>;
  createdAt: string;
  updatedAt: string;
}

const ORDER_STATUSES = [
  { status: "PENDING", icon: Clock },
  { status: "CONFIRMED", icon: CheckCircle },
  { status: "PREPARING", icon: Package },
  { status: "OUT_FOR_DELIVERY", icon: Truck },
  { status: "DELIVERED", icon: CheckCircle },
];

function canonicalStatus(status: string) {
  if (status === "PROCESSING") return "PREPARING";
  if (status === "SHIPPED") return "OUT_FOR_DELIVERY";
  return status;
}

export default function OrderTrackingPage() {
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations();

  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const getStatusLabel = (status: string) => {
    const key = status.toLowerCase();
    return t(`orderTracking.status.${key}`);
  };

  const isStatusCompleted = (status: string, currentStatus: string) => {
    const statusIndex = ORDER_STATUSES.findIndex(
      (s) => s.status === status
    );
    const currentIndex = ORDER_STATUSES.findIndex(
      (s) => s.status === canonicalStatus(currentStatus)
    );
    return statusIndex <= currentIndex;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const response = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone.replace(/\s/g, ""))}`
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Order not found");
      }

      const data = await response.json();
      setOrder(data.order);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : locale === "ar"
          ? "الطلب غير موجود"
          : locale === "he"
          ? "ההזמנה לא נמצאה"
          : "Order not found"
      );
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(
      locale === "ar" ? "ar-SA" : locale === "he" ? "he-IL" : "en-US",
      {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  };

  return (
    <div className="container-store py-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-8 text-center text-fib-xl font-bold">
          {t("orderTracking.title")}
        </h1>

        <Card className="mb-8">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={t("orderTracking.enterOrderNumber")}
                placeholder="ABL-20261217-XXXX"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                required
              />
              <Input
                label={t("orderTracking.enterPhone")}
                type="tel"
                placeholder="+970 or +972"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <Button
                type="submit"
                className="w-full gap-2"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Search className="h-5 w-5" />
                )}
                {t("orderTracking.track")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {searched && error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6 text-center">
              <XCircle className="mx-auto mb-2 h-12 w-12 text-red-400" />
              <p className="font-medium text-red-800">{error}</p>
              <p className="mt-2 text-sm text-red-600">
                {locale === "ar"
                  ? "تأكد من رقم الطلب ورقم الهاتف"
                  : locale === "he"
                  ? "ודא את מספר ההזמנה ומספר הטלפון"
                  : "Please verify the order number and phone number"}
              </p>
            </CardContent>
          </Card>
        )}

        {order && (
          <>
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>
                    {locale === "ar"
                      ? "حالة الطلب"
                      : locale === "he"
                      ? "סטטוס הזמנה"
                      : "Order Status"}
                  </CardTitle>
                  <span className="text-sm text-gray-500">
                    {order.orderNumber}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                {order.status === "CANCELLED" ? (
                  <div className="rounded-lg bg-red-50 p-4 text-center">
                    <XCircle className="mx-auto mb-2 h-12 w-12 text-red-500" />
                    <p className="font-medium text-red-800">
                      {t("orderTracking.status.cancelled")}
                    </p>
                  </div>
                ) : (
                  <div className="relative">
                    {ORDER_STATUSES.map((step, index) => {
                      const Icon = step.icon;
                      const isLast = index === ORDER_STATUSES.length - 1;
                      const isCompleted = isStatusCompleted(
                        step.status,
                        order.status
                      );
                      const isCurrent = step.status === canonicalStatus(order.status);

                      return (
                        <div key={step.status} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                                isCompleted
                                  ? isCurrent
                                    ? "bg-gray-700 text-white ring-4 ring-gray-200"
                                    : "bg-black text-white"
                                  : "bg-gray-200 text-gray-400"
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            {!isLast && (
                              <div
                                className={`h-12 w-0.5 ${
                                  isStatusCompleted(
                                    ORDER_STATUSES[index + 1].status,
                                    order.status
                                  )
                                    ? "bg-black"
                                    : "bg-gray-200"
                                }`}
                              />
                            )}
                          </div>
                          <div className="pb-8">
                            <p
                              className={`font-medium ${
                                isCompleted ? "text-black" : "text-gray-400"
                              }`}
                            >
                              {getStatusLabel(step.status)}
                            </p>
                            {isCurrent && (
                              <p className="text-sm text-gray-700">
                                {locale === "ar"
                                  ? "الحالة الحالية"
                                  : locale === "he"
                                  ? "סטטוס נוכחי"
                                  : "Current status"}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="mb-6">
              <CardContent className="p-6">
                <h3 className="mb-4 font-semibold">
                  {locale === "ar"
                    ? "تفاصيل الطلب"
                    : locale === "he"
                    ? "פרטי הזמנה"
                    : "Order Details"}
                </h3>

                <div className="mb-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-gray-500">
                        {locale === "ar"
                          ? "تاريخ الطلب"
                          : locale === "he"
                          ? "תאריך הזמנה"
                          : "Order Date"}
                      </p>
                      <p>{formatDate(order.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-gray-500">{t("checkout.phone")}</p>
                      <p dir="ltr">{order.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 sm:col-span-2">
                    <MapPin className="mt-0.5 h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-gray-500">{t("checkout.address")}</p>
                      <p>
                        {order.shippingAddress.name}
                        <br />
                        {order.shippingAddress.address}
                        <br />
                        {[order.shippingAddress.cityName, order.shippingAddress.zoneName]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="mb-3 text-sm font-medium text-gray-500">
                    {locale === "ar"
                      ? "المنتجات"
                      : locale === "he"
                      ? "מוצרים"
                      : "Items"}
                  </h4>
                  <div className="space-y-2">
                    {order.items.map((item) => {
                      const translation =
                        item.variant.product.translations.find(
                          (t) => t.locale === locale
                        ) || item.variant.product.translations[0];
                      return (
                        <div
                          key={item.id}
                          className="flex justify-between text-sm"
                        >
                          <div>
                            <span>{translation?.name || "Product"}</span>
                            {(item.variant.size || item.variant.color) && (
                              <span className="text-gray-500">
                                {" "}
                                ({item.variant.size}
                                {item.variant.size &&
                                  item.variant.color &&
                                  " / "}
                                {localizeCatalogTerm(item.variant.color, locale)})
                              </span>
                            )}
                            <span className="text-gray-500">
                              {" "}
                              × {item.quantity}
                            </span>
                          </div>
                          <span>
                            {formatPrice(
                              Number(item.price) * item.quantity,
                              locale
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 space-y-1 border-t pt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{t("cart.subtotal")}</span>
                      <span>{formatPrice(Number(order.subtotal), locale)}</span>
                    </div>
                    {Number(order.discount) > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">{t("cart.discount")}</span>
                        <span>-{formatPrice(Number(order.discount), locale)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{t("cart.shipping")}</span>
                      <span>{formatPrice(Number(order.shipping), locale)}</span>
                    </div>
                    {Number(order.taxAmount) > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">{t("cart.tax")}</span>
                        <span>{formatPrice(Number(order.taxAmount), locale)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold">
                      <span>{t("cart.total")}</span>
                      <span>{formatPrice(Number(order.total), locale)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {!searched && (
          <div className="text-center text-gray-500">
            <ShoppingBag className="mx-auto mb-4 h-16 w-16 text-gray-200" />
            <p>
              {locale === "ar"
                ? "أدخل رقم الطلب ورقم الهاتف لتتبع طلبك"
                : locale === "he"
                ? "הזן מספר הזמנה ומספר טלפון כדי לעקוב אחר ההזמנה שלך"
                : "Enter your order number and phone to track your order"}
            </p>
          </div>
        )}

        <div className="mt-8 text-center">
          <Link href={`/${locale}/products`}>
            <Button variant="outline">{t("cart.continueShopping")}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
