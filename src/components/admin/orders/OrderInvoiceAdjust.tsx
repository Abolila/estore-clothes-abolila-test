"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  orderId: string;
  locale: string;
  initial: {
    subtotal: number;
    discount: number;
    shipping: number;
    giftWrap: number;
    taxAmount: number;
    total: number;
    deliveryFeeNote?: string | null;
  };
};

const labels = {
  ar: {
    title: "تعديل فاتورة الطلب (دفع عند الاستلام)",
    shipping: "رسوم التوصيل",
    discount: "الخصم",
    giftWrap: "تغليف هدية",
    tax: "الضريبة",
    subtotal: "المجموع الفرعي",
    total: "الإجمالي",
    note: "ملاحظة التعديل",
    save: "حفظ الفاتورة",
    saved: "تم حفظ الفاتورة",
  },
  he: {
    title: "עריכת חשבונית הזמנה (מזומן במסירה)",
    shipping: "דמי משלוח",
    discount: "הנחה",
    giftWrap: "אריזת מתנה",
    tax: "מס",
    subtotal: "סכום ביניים",
    total: 'סה"כ',
    note: "הערת עריכה",
    save: "שמור חשבונית",
    saved: "החשבונית נשמרה",
  },
  en: {
    title: "Adjust order invoice (cash on delivery)",
    shipping: "Delivery fee",
    discount: "Discount",
    giftWrap: "Gift wrap",
    tax: "Tax",
    subtotal: "Subtotal",
    total: "Total",
    note: "Adjustment note",
    save: "Save invoice",
    saved: "Invoice saved",
  },
} as const;

export function OrderInvoiceAdjust({ orderId, locale, initial }: Props) {
  const t = labels[locale as keyof typeof labels] ?? labels.en;
  const [form, setForm] = useState(initial);
  const [note, setNote] = useState(initial.deliveryFeeNote ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const recomputeTotal = (next: typeof form) =>
    Math.max(
      0,
      Math.round(
        (next.subtotal - next.discount + next.shipping + next.giftWrap + next.taxAmount) * 100,
      ) / 100,
    );

  async function save() {
    setStatus("saving");
    const total = recomputeTotal(form);
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        total,
        deliveryFeeNote: note,
      }),
    });
    if (!res.ok) {
      setStatus("error");
      return;
    }
    setForm((f) => ({ ...f, total }));
    setStatus("saved");
  }

  return (
    <div className="space-y-4 rounded-lg border border-gray-200 p-4">
      <h3 className="font-semibold">{t.title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={t.subtotal}
          type="number"
          min={0}
          step="0.01"
          value={form.subtotal}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              subtotal: parseFloat(e.target.value) || 0,
              total: recomputeTotal({
                ...f,
                subtotal: parseFloat(e.target.value) || 0,
              }),
            }))
          }
        />
        <Input
          label={t.shipping}
          type="number"
          min={0}
          step="0.01"
          value={form.shipping}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              shipping: parseFloat(e.target.value) || 0,
              total: recomputeTotal({
                ...f,
                shipping: parseFloat(e.target.value) || 0,
              }),
            }))
          }
        />
        <Input
          label={t.discount}
          type="number"
          min={0}
          step="0.01"
          value={form.discount}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              discount: parseFloat(e.target.value) || 0,
              total: recomputeTotal({
                ...f,
                discount: parseFloat(e.target.value) || 0,
              }),
            }))
          }
        />
        <Input
          label={t.tax}
          type="number"
          min={0}
          step="0.01"
          value={form.taxAmount}
          readOnly
        />
        <Input
          label={t.giftWrap}
          type="number"
          min={0}
          step="0.01"
          value={form.giftWrap}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              giftWrap: parseFloat(e.target.value) || 0,
              total: recomputeTotal({
                ...f,
                giftWrap: parseFloat(e.target.value) || 0,
              }),
            }))
          }
        />
      </div>
      <Input label={t.note} value={note} onChange={(e) => setNote(e.target.value)} />
      <p className="text-lg font-bold">
        {t.total}: ₪{recomputeTotal(form).toFixed(2)}
      </p>
      <Button onClick={save} disabled={status === "saving"}>
        {status === "saved" ? t.saved : t.save}
      </Button>
    </div>
  );
}