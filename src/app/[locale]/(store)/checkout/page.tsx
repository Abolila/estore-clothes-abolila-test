"use client";

import { brand, localizeCatalogTerm } from "@/config/store.config";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Truck,
  Banknote,
  ShoppingBag,
  CheckCircle,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Tag,
  X,
  Gift,
  Shield,
  Phone,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/components/ui/toast";
import { formatPrice, normalizePhone } from "@/lib/utils";
import { getEstimatedDeliveryDate } from "@/lib/delivery-zones";
import { getSessionId } from "@/lib/activity-tracker";

type ApiZone = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameHe: string;
  baseRate: number | string;
  estimatedDays: number;
  cities: Array<{
    id: string;
    nameAr: string;
    nameEn: string;
    nameHe: string;
    rate: number | string | null;
  }>;
};

function zoneLabel(zone: ApiZone, locale: string) {
  if (locale === "ar") return zone.nameAr;
  if (locale === "he") return zone.nameHe;
  return zone.nameEn;
}

function cityLabel(
  city: ApiZone["cities"][number],
  locale: string,
) {
  if (locale === "ar") return city.nameAr;
  if (locale === "he") return city.nameHe;
  return city.nameEn;
}
import { trackActivity } from "@/lib/activity-tracker";
import {
  detectZoneFromPhone,
  getTrustSignals,
  calculateFreeShippingGap,
} from "@/lib/smart-checkout";
import { getCouponErrorMessage } from "@/lib/discounts";

interface FormData {
  name: string;
  phone: string;
  zoneId: string;
  cityId: string;
  cityName: string;
  address: string;
  notes: string;
  couponCode: string;
  giftWrap: boolean;
  giftMessage: string;
  agreeTerms: boolean;
}

interface AppliedCoupon {
  code: string;
  discountType: string;
  discountAmount: number;
  description?: string;
}

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const t = useTranslations();
  const { items, subtotal, clearCart } = useCart();
  const { addToast } = useToast();
  const isRTL = locale === "ar" || locale === "he";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const [formData, setFormData] = useState<FormData>({
    name: "",
    phone: "",
    zoneId: "",
    cityId: "",
    cityName: "",
    address: "",
    notes: "",
    couponCode: "",
    giftWrap: false,
    giftMessage: "",
    agreeTerms: false,
  });
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [apiZones, setApiZones] = useState<ApiZone[]>([]);
  const [quotedShipping, setQuotedShipping] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(350);
  const [discountLines, setDiscountLines] = useState<
    Array<{ name: string; amount: number; discountType: string; code?: string }>
  >([]);
  const [pricing, setPricing] = useState({
    totalDiscount: 0,
    shippingDiscount: 0,
    finalShipping: 0,
    finalTotal: 0,
  });

  useEffect(() => {
    trackActivity("start_checkout");
    fetch("/api/store/settings/public")
      .then((r) => r.json())
      .then((s) => setFreeShippingThreshold(Number(s.freeShippingMinOrder) || 350))
      .catch(() => setFreeShippingThreshold(350));
  }, []);

  useEffect(() => {
    fetch("/api/store/delivery-zones")
      .then((r) => r.json())
      .then((data) => setApiZones(data.zones ?? []))
      .catch(() => setApiZones([]));
  }, []);

  useEffect(() => {
    if (!formData.zoneId) {
      setQuotedShipping(0);
      setTaxRate(0);
      return;
    }
    const city = apiZones
      .flatMap((z) => z.cities)
      .find((c) => c.id === formData.cityId);
    fetch("/api/store/delivery-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        zoneId: formData.zoneId,
        cityId: formData.cityId || undefined,
        cityName: city ? cityLabel(city, locale) : undefined,
        area: formData.address,
        addressLine: formData.address,
      }),
    })
      .then((r) => r.json())
      .then((q) => {
        setQuotedShipping(Number(q.deliveryFee) || 0);
        setTaxRate(Number(q.taxRate) || 0);
      })
      .catch(() => {
        setQuotedShipping(0);
        setTaxRate(0);
      });
  }, [formData.zoneId, formData.cityId, formData.address, apiZones, locale]);

  const selectedZone = useMemo(
    () => apiZones.find((z) => z.id === formData.zoneId),
    [apiZones, formData.zoneId]
  );

  const baseShipping = quotedShipping;
  const freeShippingGap = calculateFreeShippingGap(subtotal, freeShippingThreshold);
  const isFreeShipping =
    freeShippingGap === 0 || pricing.shippingDiscount >= baseShipping;
  const shipping = pricing.finalShipping;
  const discount = pricing.totalDiscount;
  const giftWrapCost = formData.giftWrap ? brand.giftWrapPrice : 0;
  const goodsAfterDiscount = Math.max(0, subtotal - (discount - (pricing.shippingDiscount || 0)));
  const taxAmount = Math.round(((goodsAfterDiscount * taxRate) / 100) * 100) / 100;
  const total =
    (pricing.finalTotal > 0
      ? pricing.finalTotal + giftWrapCost
      : subtotal - discount + shipping + giftWrapCost) + taxAmount;

  useEffect(() => {
    if (items.length === 0) return;
    const city = apiZones.flatMap((z) => z.cities).find((c) => c.id === formData.cityId);
    fetch("/api/store/checkout/discounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale,
        items: items.map((item) => ({
          variantId: item.variantId,
          productId: item.productId,
          price: item.price,
          quantity: item.quantity,
          name: item.name,
        })),
        couponCode: appliedCoupon?.code,
        sessionId: getSessionId(),
        phone: formData.phone.replace(/\s/g, "") || undefined,
        delivery: {
          zoneId: formData.zoneId,
          cityId: formData.cityId || undefined,
          cityName: city ? cityLabel(city, locale) : undefined,
          area: formData.address,
          addressLine: formData.address,
        },
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) return;
        setDiscountLines(
          (data.discounts ?? []).map(
            (d: { name: string; amount: number; discountType: string; code?: string }) => ({
              name: d.name,
              amount: d.amount,
              discountType: d.discountType,
              code: d.code,
            }),
          ),
        );
        setPricing({
          totalDiscount: data.totalDiscount ?? 0,
          shippingDiscount: data.shippingDiscount ?? 0,
          finalShipping: data.finalShipping ?? baseShipping,
          finalTotal: data.finalTotal ?? 0,
        });
        if (data.freeShippingThreshold) {
          setFreeShippingThreshold(data.freeShippingThreshold);
        }
      })
      .catch(() => undefined);
  }, [
    items,
    subtotal,
    appliedCoupon,
    formData.zoneId,
    formData.cityId,
    formData.address,
    formData.phone,
    apiZones,
    locale,
    baseShipping,
  ]);
  const trustSignals = getTrustSignals("checkout", locale);

  const handleApplyCoupon = async () => {
    if (!formData.couponCode.trim()) return;
    
    setCouponLoading(true);
    setCouponError(null);
    
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: formData.couponCode.trim(),
          subtotal,
          sessionId: getSessionId(),
          phone: formData.phone.replace(/\s/g, "") || undefined,
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            price: item.price,
            quantity: item.quantity,
          })),
        }),
      });
      
      const data = await response.json();
      
      if (!data.valid) {
        setCouponError(getCouponErrorMessage(data.error, locale));
        return;
      }
      
      setAppliedCoupon({
        code: data.coupon.code,
        discountType: data.coupon.discountType,
        discountAmount: data.coupon.discountAmount,
        description: data.coupon.description,
      });
      
      addToast({
        type: "success",
        title: locale === "ar" ? "تم تطبيق الكود!" : locale === "he" ? "הקופון הוחל!" : "Coupon applied!",
      });
    } catch {
      setCouponError(
        locale === "ar"
          ? "فشل في التحقق من الكود"
          : locale === "he"
          ? "שגיאה באימות הקופון"
          : "Failed to validate coupon"
      );
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setFormData((prev) => ({ ...prev, couponCode: "" }));
    setCouponError(null);
  };

  useEffect(() => {
    if (formData.phone.length >= 10) {
      const detected = detectZoneFromPhone(formData.phone);
      if (detected && !formData.zoneId) {
        setFormData((prev) => ({
          ...prev,
          zoneId: detected.zoneId,
          cityId: detected.cityId || "",
        }));
      }
    }
  }, [formData.phone, formData.zoneId]);

  const zoneOptions = [
    {
      value: "",
      label:
        locale === "ar"
          ? "اختر منطقة التوصيل"
          : locale === "he"
          ? "בחר אזור משלוח"
          : "Select delivery zone",
    },
    ...apiZones.map((zone) => ({
      value: zone.id,
      label: zoneLabel(zone, locale),
    })),
  ];

  const cityOptions = useMemo(() => {
    if (!selectedZone) {
      return [
        {
          value: "",
          label:
            locale === "ar"
              ? "اختر المنطقة أولاً"
              : locale === "he"
              ? "בחר אזור קודם"
              : "Select zone first",
        },
      ];
    }
    return [
      {
        value: "",
        label:
          locale === "ar"
            ? "اختر المدينة"
            : locale === "he"
            ? "בחר עיר"
            : "Select city",
      },
      ...selectedZone.cities.map((city) => ({
        value: city.id,
        label: cityLabel(city, locale),
      })),
    ];
  }, [selectedZone, locale]);

  const handleChange = (field: keyof FormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (field === "zoneId") {
      setFormData((prev) => ({ ...prev, cityId: "" }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<FormData> = {};

    if (!formData.name.trim()) {
      newErrors.name =
        locale === "ar"
          ? "الاسم مطلوب"
          : locale === "he"
          ? "נדרש שם"
          : "Name is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone =
        locale === "ar"
          ? "رقم الهاتف مطلوب"
          : locale === "he"
          ? "נדרש מספר טלפון"
          : "Phone is required";
    } else {
      const phoneValidation = normalizePhone(formData.phone.replace(/\s/g, ""));
      if (!phoneValidation) {
        newErrors.phone =
          locale === "ar"
            ? "رقم هاتف غير صالح (استخدم +970 أو +972)"
            : locale === "he"
            ? "מספר טלפון לא תקין (השתמש ב-+970 או +972)"
            : "Invalid phone (use +970 or +972)";
      }
    }

    if (!formData.zoneId) {
      newErrors.zoneId =
        locale === "ar"
          ? "اختر منطقة التوصيل"
          : locale === "he"
          ? "בחר אזור משלוח"
          : "Select delivery zone";
    }

    const zoneHasCities = Boolean(selectedZone?.cities.length);
    if (zoneHasCities && !formData.cityId) {
      newErrors.cityId =
        locale === "ar"
          ? "اختر المدينة"
          : locale === "he"
          ? "בחר עיר"
          : "Select city";
    } else if (!zoneHasCities && !formData.cityName.trim() && !formData.cityId) {
      newErrors.cityId =
        locale === "ar"
          ? "أدخل المدينة"
          : locale === "he"
          ? "הזן עיר"
          : "Enter city";
    }

    if (!formData.address.trim()) {
      newErrors.address =
        locale === "ar"
          ? "العنوان مطلوب"
          : locale === "he"
          ? "נדרשת כתובת"
          : "Address is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      addToast({
        type: "error",
        title:
          locale === "ar"
            ? "السلة فارغة"
            : locale === "he"
            ? "העגלה ריקה"
            : "Cart is empty",
      });
      return;
    }

    if (!validateForm()) {
      addToast({
        type: "error",
        title:
          locale === "ar"
            ? "يرجى تصحيح الأخطاء"
            : locale === "he"
            ? "אנא תקן את השגיאות"
            : "Please fix the errors",
      });
      return;
    }

    if (!formData.agreeTerms) {
      addToast({
        type: "error",
        title:
          locale === "ar"
            ? "يجب الموافقة على الشروط"
            : locale === "he"
            ? "יש להסכים לתנאים"
            : "You must agree to the terms",
      });
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
          customerName: formData.name,
          shippingCity: selectedZone
            ? selectedZone.cities.find((c) => c.id === formData.cityId)
              ? cityLabel(selectedZone.cities.find((c) => c.id === formData.cityId)!, locale)
              : formData.cityName.trim() || undefined
            : formData.cityName.trim() || undefined,
          shippingArea: formData.address,
          shippingAddress: {
            name: formData.name,
            zoneId: formData.zoneId,
            zoneSlug: selectedZone?.slug,
            zoneName: selectedZone ? zoneLabel(selectedZone, locale) : "",
            cityId: formData.cityId || undefined,
            city:
              selectedZone?.cities.find((c) => c.id === formData.cityId)?.nameEn ||
              formData.cityName.trim() ||
              undefined,
            cityName: selectedZone
              ? selectedZone.cities.find((c) => c.id === formData.cityId)
                ? cityLabel(selectedZone.cities.find((c) => c.id === formData.cityId)!, locale)
                : formData.cityName.trim() || undefined
              : formData.cityName.trim() || undefined,
            street: formData.address,
            area: formData.address,
            address: formData.address,
            notes: formData.notes,
          },
          phone: formData.phone.replace(/\s/g, ""),
          sessionId: getSessionId(),
          notes: formData.notes,
          couponCode: appliedCoupon?.code,
          couponDiscount: discount,
          locale,
          isGift: formData.giftWrap,
          giftMessage: formData.giftMessage || undefined,
          giftWrapCost: giftWrapCost,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to place order");
      }

      const order = await response.json();
      clearCart();
      const phoneQs = encodeURIComponent(formData.phone.replace(/\s/g, ""));
      router.push(
        `/${locale}/order-confirmation?orderNumber=${encodeURIComponent(order.orderNumber)}&phone=${phoneQs}`,
      );
    } catch (error) {
      addToast({
        type: "error",
        title:
          locale === "ar"
            ? "فشل في إرسال الطلب"
            : locale === "he"
            ? "שגיאה בשליחת ההזמנה"
            : "Failed to place order",
        message: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-store py-16">
        <div className="mx-auto max-w-md text-center">
          <ShoppingBag className="mx-auto mb-4 h-16 w-16 text-gray-300" />
          <h1 className="mb-2 text-fib-xl font-bold">{t("checkout.title")}</h1>
          <p className="mb-4 text-gray-500">{t("cart.empty")}</p>
          <p className="mb-8 text-sm text-gray-900">{t("checkout.cashOnDelivery")}</p>
          <Link href={`/${locale}/products`}>
            <Button>{t("cart.continueShopping")}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-store py-8">
      <h1 className="mb-8 text-fib-xl font-bold">{t("checkout.title")}</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5" />
                  {t("checkout.shippingInfo")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  label={t("checkout.fullName")}
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  error={errors.name}
                  required
                  autoComplete="name"
                />
                <Input
                  label={t("checkout.phone")}
                  type="tel"
                  placeholder="+970 599 123 456"
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  error={errors.phone}
                  hint={
                    locale === "ar"
                      ? "أدخل رقمك بصيغة +970 أو +972"
                      : locale === "he"
                      ? "הזן את המספר שלך בפורמט +970 או +972"
                      : "Enter your number in +970 or +972 format"
                  }
                  required
                  autoComplete="tel"
                />
                <Select
                  label={
                    locale === "ar"
                      ? "منطقة التوصيل"
                      : locale === "he"
                      ? "אזור משלוח"
                      : "Delivery Zone"
                  }
                  options={zoneOptions}
                  value={formData.zoneId}
                  onChange={(e) => handleChange("zoneId", e.target.value)}
                  error={errors.zoneId}
                  required
                />
                {selectedZone && selectedZone.cities.length === 0 ? (
                  <Input
                    label={t("checkout.city")}
                    value={formData.cityName}
                    onChange={(e) => handleChange("cityName", e.target.value)}
                    error={errors.cityId}
                    required
                    autoComplete="address-level2"
                  />
                ) : (
                  <Select
                    label={t("checkout.city")}
                    options={cityOptions}
                    value={formData.cityId}
                    onChange={(e) => handleChange("cityId", e.target.value)}
                    error={errors.cityId}
                    disabled={!formData.zoneId}
                    required
                  />
                )}
                <Input
                  label={t("checkout.address")}
                  value={formData.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  error={errors.address}
                  hint={
                    locale === "ar"
                      ? "الشارع، رقم البناية، الطابق (مثال: شارع الإرسال، بناية 5، الطابق 2)"
                      : locale === "he"
                      ? "רחוב, מספר בניין, קומה (לדוגמה: רחוב הרצל 5, קומה 2)"
                      : "Street, building number, floor (e.g. Main St. 5, Floor 2)"
                  }
                  required
                  autoComplete="street-address"
                />
                <Input
                  label={
                    locale === "ar"
                      ? "ملاحظات للتوصيل"
                      : locale === "he"
                      ? "הערות למשלוח"
                      : "Delivery Notes"
                  }
                  value={formData.notes}
                  onChange={(e) => handleChange("notes", e.target.value)}
                  hint={
                    locale === "ar"
                      ? "اختياري - معلم قريب أو تعليمات خاصة"
                      : locale === "he"
                      ? "אופציונלי - ציון דרך קרוב או הוראות מיוחדות"
                      : "Optional - nearby landmark or special instructions"
                  }
                />

                {selectedZone && (
                  <div className="rounded-lg bg-gray-100 p-4">
                    <div className="flex items-center gap-2 text-gray-900">
                      <Truck className="h-5 w-5" />
                      <span className="font-medium">
                        {locale === "ar"
                          ? "موعد التوصيل المتوقع"
                          : locale === "he"
                          ? "זמן משלוח משוער"
                          : "Estimated Delivery"}
                      </span>
                    </div>
                    <p className="mt-1 text-gray-900">
                      {(() => {
                        const est = getEstimatedDeliveryDate({
                          id: selectedZone.id,
                          nameAr: selectedZone.nameAr,
                          nameHe: selectedZone.nameHe,
                          nameEn: selectedZone.nameEn,
                          cities: [],
                          shippingCost: Number(selectedZone.baseRate),
                          estimatedDays: selectedZone.estimatedDays,
                          estimatedDaysMax: selectedZone.estimatedDays + 2,
                        });
                        return locale === "ar"
                          ? `${est.min.toLocaleDateString("ar")} – ${est.max.toLocaleDateString("ar")}`
                          : `${est.min.toLocaleDateString(locale)} – ${est.max.toLocaleDateString(locale)}`;
                      })()}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-5 w-5" />
                  {t("cart.couponCode")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-lg border-2 border-black bg-gray-100 p-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        {appliedCoupon.code}
                      </p>
                      <p className="text-sm text-gray-700">
                        {appliedCoupon.discountType === "FREE_SHIPPING"
                          ? t("cart.freeShipping")
                          : `-${formatPrice(appliedCoupon.discountAmount, locale)}`}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleRemoveCoupon}
                      className="text-gray-900 hover:text-red-600"
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      placeholder={
                        locale === "ar"
                          ? "أدخل كود الخصم"
                          : locale === "he"
                          ? "הזן קוד קופון"
                          : "Enter coupon code"
                      }
                      value={formData.couponCode}
                      onChange={(e) =>
                        handleChange("couponCode", e.target.value.toUpperCase())
                      }
                      error={couponError || undefined}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleApplyCoupon}
                      disabled={couponLoading || !formData.couponCode.trim()}
                    >
                      {couponLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        t("common.apply")
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gift className="h-5 w-5" />
                  {t("cart.giftWrap")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={formData.giftWrap}
                    onChange={(e) => handleChange("giftWrap", e.target.checked)}
                    className="h-5 w-5 rounded border-gray-300"
                  />
                  <span className="flex-1">
                    {locale === "ar"
                      ? "تغليف كهدية (+₪10)"
                      : locale === "he"
                      ? "עטיפת מתנה (+₪10)"
                      : "Gift wrapping (+₪10)"}
                  </span>
                </label>
                {formData.giftWrap && (
                  <Input
                    label={t("cart.giftMessage")}
                    value={formData.giftMessage}
                    onChange={(e) => handleChange("giftMessage", e.target.value)}
                    placeholder={
                      locale === "ar"
                        ? "أضف رسالة شخصية (اختياري)"
                        : locale === "he"
                        ? "הוסף הודעה אישית (אופציונלי)"
                        : "Add a personal message (optional)"
                    }
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Banknote className="h-5 w-5" />
                  {t("checkout.paymentMethod")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border-2 border-black bg-gray-100 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-700">
                      <CheckCircle className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {t("checkout.cashOnDelivery")}
                      </p>
                      <p className="text-sm text-gray-900">
                        {locale === "ar"
                          ? "ادفع نقداً عند استلام طلبك - آمن وبدون مخاطر 💵"
                          : locale === "he"
                          ? "שלם במזומן עם קבלת ההזמנה - בטוח וללא סיכון 💵"
                          : "Pay cash when you receive your order - safe and risk-free 💵"}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-4 rounded-lg bg-gray-50 p-4">
              {trustSignals.map((signal, i) => (
                <span key={i} className="text-sm text-gray-600">
                  {signal}
                </span>
              ))}
            </div>
          </div>

          <div>
            <Card className="sticky top-24">
              <CardContent className="p-6">
                <h2 className="mb-4 text-lg font-semibold">
                  {locale === "ar"
                    ? "ملخص الطلب"
                    : locale === "he"
                    ? "סיכום הזמנה"
                    : "Order Summary"}
                </h2>

                <div className="mb-4 max-h-64 space-y-3 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.variantId} className="flex gap-3">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded bg-gray-100">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <ShoppingBag className="h-6 w-6 text-gray-300" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium">
                          {item.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.size && `${item.size}`}
                          {item.size && item.color && " / "}
                          {item.color && localizeCatalogTerm(item.color, locale)}
                          {" × "}
                          {item.quantity}
                        </p>
                        <p className="text-sm font-bold">
                          {formatPrice(item.price * item.quantity, locale)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{t("cart.subtotal")}</span>
                    <span>{formatPrice(subtotal, locale)}</span>
                  </div>
                  {discountLines
                    .filter((line) => line.discountType !== "FREE_SHIPPING")
                    .map((line) => (
                      <div
                        key={`${line.name}-${line.code ?? ""}`}
                        className="flex justify-between text-sm text-gray-700"
                      >
                        <span>
                          {line.name}
                          {line.code ? ` (${line.code})` : ""}
                        </span>
                        <span>-{formatPrice(line.amount, locale)}</span>
                      </div>
                    ))}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{t("cart.shipping")}</span>
                    <span>
                      {!selectedZone ? (
                        locale === "ar"
                          ? "اختر المنطقة"
                          : locale === "he"
                          ? "בחר אזור"
                          : "Select zone"
                      ) : isFreeShipping ? (
                        <span className="text-gray-700">{t("cart.freeShipping")}</span>
                      ) : (
                        formatPrice(shipping, locale)
                      )}
                    </span>
                  </div>
                  {taxAmount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">{t("cart.tax")} ({taxRate}%)</span>
                      <span>{formatPrice(taxAmount, locale)}</span>
                    </div>
                  )}
                  {formData.giftWrap && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">{t("cart.giftWrap")}</span>
                      <span>{formatPrice(giftWrapCost, locale)}</span>
                    </div>
                  )}
                  {freeShippingGap > 0 && !appliedCoupon && (
                    <p className="text-xs text-gray-700">
                      {locale === "ar"
                        ? `أضف ₪${freeShippingGap.toFixed(0)} للحصول على شحن مجاني!`
                        : locale === "he"
                        ? `הוסף ₪${freeShippingGap.toFixed(0)} למשלוח חינם!`
                        : `Add ₪${freeShippingGap.toFixed(0)} more for free shipping!`}
                    </p>
                  )}
                  <div className="flex justify-between border-t pt-2 text-lg font-bold">
                    <span>{t("cart.total")}</span>
                    <span>{formatPrice(total, locale)}</span>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={formData.agreeTerms}
                      onChange={(e) =>
                        handleChange("agreeTerms", e.target.checked)
                      }
                      className="mt-1 h-4 w-4 rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-600">
                      {locale === "ar"
                        ? "أوافق على شروط الخدمة وسياسة الخصوصية"
                        : locale === "he"
                        ? "אני מסכים לתנאי השירות ומדיניות הפרטיות"
                        : "I agree to the terms of service and privacy policy"}
                    </span>
                  </label>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full gap-2 text-base"
                    disabled={isSubmitting || !formData.agreeTerms}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        {locale === "ar"
                          ? "جاري الإرسال..."
                          : locale === "he"
                          ? "שולח..."
                          : "Placing order..."}
                      </>
                    ) : (
                      <>
                        {t("checkout.placeOrder")}
                        <Arrow className="h-5 w-5" />
                      </>
                    )}
                  </Button>
                </div>

                <div className="mt-4 rounded-lg bg-gray-100 p-3 text-center">
                  <p className="text-sm font-medium text-gray-900">
                    {locale === "ar"
                      ? "💵 ادفع فقط عند استلام طلبك"
                      : locale === "he"
                      ? "💵 שלם רק כשתקבל את ההזמנה"
                      : "💵 Pay only when you receive your order"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
