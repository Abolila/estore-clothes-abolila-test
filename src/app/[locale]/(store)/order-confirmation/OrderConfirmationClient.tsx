"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  CheckCircle,
  Printer,
  MessageCircle,
  Package,
  Truck,
  Calendar,
  Phone,
  MapPin,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatPrice } from "@/lib/utils";
import { trackActivity } from "@/lib/activity-tracker";

interface OrderDetails {
  orderNumber: string;
  status: string;
  phone: string;
  subtotal: number;
  shipping: number;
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
}

export default function OrderConfirmationClient() {
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = params.locale as string;
  const t = useTranslations();
  const orderNumber = searchParams.get("orderNumber");
  const phoneParam = searchParams.get("phone");

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderNumber || !phoneParam) {
      setError("No order number provided");
      setLoading(false);
      return;
    }

    async function fetchOrder() {
      try {
        const response = await fetch(
          `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber!)}&phone=${encodeURIComponent(phoneParam!.replace(/\s/g, ""))}`,
        );
        if (!response.ok) throw new Error("Failed to fetch order");
        const data = await response.json();
        if (data.order) {
          setOrder(data.order);
          trackActivity("complete_order", { orderId: data.order.id });
        } else {
          setError("Order not found");
        }
      } catch (err) {
        setError("Failed to load order details");
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
  }, [orderNumber, phoneParam]);

  const handlePrint = () => {
    window.print();
  };

  const getWhatsAppLink = () => {
    const phone = "972599000000";
    const message = encodeURIComponent(
      locale === "ar"
        ? `مرحباً، لقد قمت بطلب رقم ${orderNumber} وأريد التأكيد`
        : locale === "he"
        ? `שלום, ביצעתי הזמנה מספר ${orderNumber} ואני רוצה לאשר`
        : `Hi, I placed order #${orderNumber} and want to confirm`
    );
    return `https://wa.me/${phone}?text=${message}`;
  };

  const getEstimatedDelivery = () => {
    const orderDate = order ? new Date(order.createdAt) : new Date();
    const minDays = 2;
    const maxDays = 5;
    const minDate = new Date(orderDate);
    minDate.setDate(minDate.getDate() + minDays);
    const maxDate = new Date(orderDate);
    maxDate.setDate(maxDate.getDate() + maxDays);

    const dateOptions: Intl.DateTimeFormatOptions = {
      weekday: "long",
      month: "short",
      day: "numeric",
    };

    const minStr = minDate.toLocaleDateString(
      locale === "ar" ? "ar-SA" : locale === "he" ? "he-IL" : "en-US",
      dateOptions
    );
    const maxStr = maxDate.toLocaleDateString(
      locale === "ar" ? "ar-SA" : locale === "he" ? "he-IL" : "en-US",
      dateOptions
    );

    return `${minStr} - ${maxStr}`;
  };

  if (loading) {
    return (
      <div className="container-store py-16">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container-store py-16">
        <div className="mx-auto max-w-md text-center">
          <Package className="mx-auto mb-4 h-16 w-16 text-gray-300" />
          <h1 className="mb-2 text-fib-xl font-bold">
            {locale === "ar"
              ? "الطلب غير موجود"
              : locale === "he"
              ? "ההזמנה לא נמצאה"
              : "Order Not Found"}
          </h1>
          <p className="mb-8 text-gray-500">{error}</p>
          <Link href={`/${locale}`}>
            <Button>{t("nav.home")}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-store py-8 print:py-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center print:mb-4">
          <div className="mb-4 inline-flex h-20 w-20 items-center justify-center rounded-full bg-green-100 print:h-12 print:w-12">
            <CheckCircle className="h-10 w-10 text-green-600 print:h-6 print:w-6" />
          </div>
          <h1 className="mb-2 text-fib-xl font-bold text-green-800">
            {t("checkout.orderSuccess")}
          </h1>
          <p className="text-gray-600">
            {locale === "ar"
              ? "شكراً لك! سنتواصل معك قريباً لتأكيد الطلب"
              : locale === "he"
              ? "תודה! ניצור איתך קשר בקרוב לאישור ההזמנה"
              : "Thank you! We'll contact you soon to confirm the order"}
          </p>
        </div>

        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="mb-4 flex items-center justify-between border-b pb-4">
              <div>
                <p className="text-sm text-gray-500">
                  {t("checkout.orderNumber")}
                </p>
                <p className="text-xl font-bold">{order.orderNumber}</p>
              </div>
              <div className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-medium text-yellow-800">
                {locale === "ar"
                  ? "قيد الانتظار"
                  : locale === "he"
                  ? "ממתין"
                  : "Pending"}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">
                    {locale === "ar"
                      ? "موعد التوصيل المتوقع"
                      : locale === "he"
                      ? "זמן משלוח משוער"
                      : "Estimated Delivery"}
                  </p>
                  <p className="text-sm text-gray-600">
                    {getEstimatedDelivery()}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">{t("checkout.phone")}</p>
                  <p className="text-sm text-gray-600" dir="ltr">
                    {order.phone}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 sm:col-span-2">
                <MapPin className="mt-0.5 h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">{t("checkout.address")}</p>
                  <p className="text-sm text-gray-600">
                    {order.shippingAddress.name}
                    <br />
                    {order.shippingAddress.address}
                    <br />
                    {order.shippingAddress.cityName},{" "}
                    {order.shippingAddress.zoneName}
                    {order.shippingAddress.notes && (
                      <>
                        <br />
                        <span className="text-gray-400">
                          {order.shippingAddress.notes}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardContent className="p-6">
            <h2 className="mb-4 font-semibold">
              {locale === "ar"
                ? "تفاصيل الطلب"
                : locale === "he"
                ? "פרטי הזמנה"
                : "Order Details"}
            </h2>

            <div className="mb-4 space-y-3">
              {order.items.map((item) => {
                const translation = item.variant.product.translations.find(
                  (t) => t.locale === locale
                ) || item.variant.product.translations[0];
                return (
                  <div key={item.id} className="flex justify-between text-sm">
                    <div>
                      <span>{translation?.name || "Product"}</span>
                      {(item.variant.size || item.variant.color) && (
                        <span className="text-gray-500">
                          {" "}
                          ({item.variant.size}
                          {item.variant.size && item.variant.color && " / "}
                          {item.variant.color})
                        </span>
                      )}
                      <span className="text-gray-500"> × {item.quantity}</span>
                    </div>
                    <span>{formatPrice(Number(item.price) * item.quantity, locale)}</span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 border-t pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{t("cart.subtotal")}</span>
                <span>{formatPrice(Number(order.subtotal), locale)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{t("cart.shipping")}</span>
                <span>{formatPrice(Number(order.shipping), locale)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-lg font-bold">
                <span>{t("cart.total")}</span>
                <span>{formatPrice(Number(order.total), locale)}</span>
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-green-50 p-3 text-center">
              <p className="text-sm font-medium text-green-800">
                {locale === "ar"
                  ? "💵 الدفع نقداً عند الاستلام"
                  : locale === "he"
                  ? "💵 תשלום במזומן במשלוח"
                  : "💵 Cash on Delivery"}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 print:hidden sm:flex-row">
          <a
            href={getWhatsAppLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button variant="outline" className="w-full gap-2" size="lg">
              <MessageCircle className="h-5 w-5 text-green-600" />
              {locale === "ar"
                ? "تواصل عبر واتساب"
                : locale === "he"
                ? "צור קשר בוואטסאפ"
                : "Contact via WhatsApp"}
            </Button>
          </a>
          <Button
            variant="outline"
            className="flex-1 gap-2"
            size="lg"
            onClick={handlePrint}
          >
            <Printer className="h-5 w-5" />
            {locale === "ar"
              ? "طباعة الطلب"
              : locale === "he"
              ? "הדפס הזמנה"
              : "Print Order"}
          </Button>
        </div>

        <div className="mt-6 text-center print:hidden">
          <Link href={`/${locale}/order-tracking`}>
            <Button variant="ghost" className="gap-2">
              <Truck className="h-5 w-5" />
              {t("orderTracking.title")}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
