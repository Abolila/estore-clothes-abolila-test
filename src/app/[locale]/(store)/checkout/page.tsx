import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CreditCard, Truck } from "lucide-react";

interface CheckoutPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { locale } = await params;
  const t = await getTranslations();

  const deliveryZones = [
    { value: "west-bank", label: locale === "ar" ? "الضفة الغربية" : locale === "he" ? "הגדה המערבית" : "West Bank" },
    { value: "jerusalem", label: locale === "ar" ? "القدس" : locale === "he" ? "ירושלים" : "Jerusalem" },
    { value: "israel", label: locale === "ar" ? "إسرائيل" : locale === "he" ? "ישראל" : "Israel" },
  ];

  return (
    <div className="container-store py-8">
      <h1 className="mb-8 text-fib-xl font-bold">{t("checkout.title")}</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" />
                {t("checkout.shippingInfo")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input label={t("checkout.fullName")} required />
              <Input
                label={t("checkout.phone")}
                type="tel"
                placeholder="+970 or +972"
                required
              />
              <Select
                label={locale === "ar" ? "منطقة التوصيل" : locale === "he" ? "אזור משלוח" : "Delivery Zone"}
                options={deliveryZones}
                required
              />
              <Input label={t("checkout.city")} required />
              <Input label={t("checkout.address")} required />
              <Input
                label={t("checkout.notes")}
                hint={locale === "ar" ? "اختياري" : locale === "he" ? "אופציונלי" : "Optional"}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                {t("checkout.paymentMethod")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border-2 border-black bg-gray-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-black">
                    <div className="h-2.5 w-2.5 rounded-full bg-black" />
                  </div>
                  <div>
                    <p className="font-medium">{t("checkout.cashOnDelivery")}</p>
                    <p className="text-sm text-gray-500">
                      {locale === "ar"
                        ? "ادفع نقداً عند استلام طلبك"
                        : locale === "he"
                        ? "שלם במזומן עם קבלת ההזמנה"
                        : "Pay cash when you receive your order"}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardContent className="p-6">
              <h2 className="mb-4 text-lg font-semibold">
                {locale === "ar" ? "ملخص الطلب" : locale === "he" ? "סיכום הזמנה" : "Order Summary"}
              </h2>

              <div className="mb-4 space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="h-16 w-16 shrink-0 rounded bg-gray-100" />
                    <div className="flex-1">
                      <p className="text-sm font-medium line-clamp-1">Product Name</p>
                      <p className="text-xs text-gray-500">Size: M × 1</p>
                      <p className="text-sm font-bold">₪149</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">{t("cart.subtotal")}</span>
                  <span>₪298</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">{t("cart.shipping")}</span>
                  <span>₪25</span>
                </div>
                <div className="flex justify-between border-t pt-2 font-bold">
                  <span>{t("cart.total")}</span>
                  <span>₪323</span>
                </div>
              </div>

              <Button className="mt-6 w-full">{t("checkout.placeOrder")}</Button>

              <p className="mt-4 text-center text-xs text-gray-500">
                {locale === "ar"
                  ? "بالضغط على تأكيد الطلب، أنت توافق على شروط الخدمة"
                  : locale === "he"
                  ? "בלחיצה על ביצוע הזמנה, אתה מסכים לתנאי השימוש"
                  : "By placing your order, you agree to our terms of service"}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
