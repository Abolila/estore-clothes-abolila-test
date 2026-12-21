"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Store, Truck, Shield } from "lucide-react";

type Zone = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameHe: string;
  baseRate: number | string;
  estimatedDays: number;
};

type SettingsFormProps = {
  locale: string;
  initialSettings: Record<string, string>;
  initialZones: Zone[];
};

function zoneName(zone: Zone, locale: string) {
  if (locale === "ar") return zone.nameAr;
  if (locale === "he") return zone.nameHe;
  return zone.nameEn;
}

export function SettingsForm({ locale, initialSettings, initialZones }: SettingsFormProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [zones, setZones] = useState(initialZones);
  const [saveMessage, setSaveMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [zoneDraft, setZoneDraft] = useState({ baseRate: "", estimatedDays: "", nameEn: "", nameAr: "", nameHe: "" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  async function saveSettings() {
    setSaveMessage("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        store_name: settings.store_name ?? "",
        store_name_ar: settings.store_name_ar ?? "",
        store_name_he: settings.store_name_he ?? "",
        store_email: settings.store_email ?? "",
        store_phone: settings.store_phone ?? "",
        free_shipping_threshold: settings.free_shipping_threshold ?? "",
      }),
    });
    if (!res.ok) {
      setSaveMessage(locale === "ar" ? "تعذر الحفظ" : locale === "he" ? "השמירה נכשלה" : "Save failed");
      return;
    }
    const data = await res.json();
    setSettings((prev) => ({ ...prev, ...data.settings }));
    setSaveMessage(locale === "ar" ? "تم الحفظ" : locale === "he" ? "נשמר" : "Saved");
  }

  function openZone(zone: Zone) {
    setEditingZone(zone);
    setZoneDraft({
      baseRate: String(zone.baseRate),
      estimatedDays: String(zone.estimatedDays),
      nameEn: zone.nameEn,
      nameAr: zone.nameAr,
      nameHe: zone.nameHe,
    });
  }

  async function saveZone() {
    if (!editingZone) return;
    const res = await fetch(`/api/admin/delivery-zones/${editingZone.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameEn: zoneDraft.nameEn,
        nameAr: zoneDraft.nameAr,
        nameHe: zoneDraft.nameHe,
        baseRate: Number(zoneDraft.baseRate),
        estimatedDays: Number(zoneDraft.estimatedDays),
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setZones((prev) => prev.map((zone) => (zone.id === data.zone.id ? { ...zone, ...data.zone, baseRate: Number(data.zone.baseRate) } : zone)));
    setEditingZone(null);
  }

  async function changePassword() {
    setPasswordMessage("");
    const res = await fetch("/api/admin/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(passwords),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPasswordMessage(data.error || (locale === "ar" ? "تعذر تغيير كلمة المرور" : locale === "he" ? "שינוי הסיסמה נכשל" : "Password change failed"));
      return;
    }
    setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setPasswordMessage(locale === "ar" ? "تم تغيير كلمة المرور" : locale === "he" ? "הסיסמה עודכנה" : "Password updated");
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Store className="h-5 w-5" />
            <div>
              <CardTitle>
                {locale === "ar" ? "معلومات المتجر" : locale === "he" ? "פרטי החנות" : "Store Information"}
              </CardTitle>
              <CardDescription>
                {locale === "ar" ? "الإعدادات الأساسية للمتجر" : locale === "he" ? "הגדרות בסיסיות של החנות" : "Basic store settings"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label={locale === "ar" ? "اسم المتجر (إنجليزي)" : locale === "he" ? "שם החנות (אנגלית)" : "Store Name"}
            value={settings.store_name ?? ""}
            onChange={(e) => setSettings((s) => ({ ...s, store_name: e.target.value }))}
          />
          <Input
            label={locale === "ar" ? "اسم المتجر (عربي)" : locale === "he" ? "שם החנות (ערבית)" : "Store name (Arabic)"}
            value={settings.store_name_ar ?? ""}
            onChange={(e) => setSettings((s) => ({ ...s, store_name_ar: e.target.value }))}
          />
          <Input
            label={locale === "ar" ? "اسم المتجر (عبري)" : locale === "he" ? "שם החנות (עברית)" : "Store name (Hebrew)"}
            value={settings.store_name_he ?? ""}
            onChange={(e) => setSettings((s) => ({ ...s, store_name_he: e.target.value }))}
          />
          <Input
            label={locale === "ar" ? "البريد الإلكتروني" : locale === "he" ? "אימייל" : "Email"}
            type="email"
            dir="ltr"
            className="text-start"
            value={settings.store_email ?? ""}
            onChange={(e) => setSettings((s) => ({ ...s, store_email: e.target.value }))}
          />
          <Input
            label={locale === "ar" ? "رقم الهاتف" : locale === "he" ? "מספר טלפון" : "Phone Number"}
            type="tel"
            dir="ltr"
            className="text-start [unicode-bidi:isolate]"
            value={settings.store_phone ?? ""}
            onChange={(e) => setSettings((s) => ({ ...s, store_phone: e.target.value }))}
          />
          <Input
            label={locale === "ar" ? "حد الشحن المجاني" : locale === "he" ? "סף משלוח חינם" : "Free shipping threshold"}
            type="number"
            value={settings.free_shipping_threshold ?? ""}
            onChange={(e) => setSettings((s) => ({ ...s, free_shipping_threshold: e.target.value }))}
          />
          <Button type="button" onClick={saveSettings}>
            {locale === "ar" ? "حفظ التغييرات" : locale === "he" ? "שמור שינויים" : "Save Changes"}
          </Button>
          {saveMessage ? <p className="text-sm text-gray-600">{saveMessage}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Truck className="h-5 w-5" />
            <div>
              <CardTitle>
                {locale === "ar" ? "مناطق التوصيل" : locale === "he" ? "אזורי משלוח" : "Delivery Zones"}
              </CardTitle>
              <CardDescription>
                {locale === "ar" ? "إعدادات مناطق وأسعار التوصيل" : locale === "he" ? "הגדרות אזורים ומחירי משלוח" : "Delivery zone and pricing settings"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {zones.map((zone) => (
              <div key={zone.id} className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="font-medium">{zoneName(zone, locale)}</p>
                  <p className="text-sm text-gray-500">
                    {zone.estimatedDays} {locale === "ar" ? "أيام" : locale === "he" ? "ימים" : "days"}
                  </p>
                </div>
                <div className="text-end">
                  <p className="font-bold">₪{Number(zone.baseRate)}</p>
                  <Button type="button" variant="ghost" size="sm" onClick={() => openZone(zone)}>
                    {locale === "ar" ? "تعديل" : locale === "he" ? "ערוך" : "Edit"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {editingZone ? (
            <div className="mt-4 space-y-3 rounded-lg border p-4">
              <p className="font-medium">
                {locale === "ar" ? "تعديل المنطقة" : locale === "he" ? "עריכת אזור" : "Edit zone"}: {zoneName(editingZone, locale)}
              </p>
              <Input label="English" value={zoneDraft.nameEn} onChange={(e) => setZoneDraft((d) => ({ ...d, nameEn: e.target.value }))} />
              <Input label="العربية" value={zoneDraft.nameAr} onChange={(e) => setZoneDraft((d) => ({ ...d, nameAr: e.target.value }))} />
              <Input label="עברית" value={zoneDraft.nameHe} onChange={(e) => setZoneDraft((d) => ({ ...d, nameHe: e.target.value }))} />
              <Input label={locale === "ar" ? "السعر" : locale === "he" ? "מחיר" : "Rate"} type="number" value={zoneDraft.baseRate} onChange={(e) => setZoneDraft((d) => ({ ...d, baseRate: e.target.value }))} />
              <Input label={locale === "ar" ? "أيام التقدير" : locale === "he" ? "ימי משלוח" : "Estimated days"} type="number" value={zoneDraft.estimatedDays} onChange={(e) => setZoneDraft((d) => ({ ...d, estimatedDays: e.target.value }))} />
              <div className="flex gap-2">
                <Button type="button" onClick={saveZone}>
                  {locale === "ar" ? "حفظ المنطقة" : locale === "he" ? "שמור אזור" : "Save zone"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setEditingZone(null)}>
                  {locale === "ar" ? "إلغاء" : locale === "he" ? "ביטול" : "Cancel"}
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5" />
            <div>
              <CardTitle>{locale === "ar" ? "الأمان" : locale === "he" ? "אבטחה" : "Security"}</CardTitle>
              <CardDescription>
                {locale === "ar" ? "إعدادات الأمان والصلاحيات" : locale === "he" ? "הגדרות אבטחה והרשאות" : "Security and permission settings"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label={locale === "ar" ? "كلمة المرور الحالية" : locale === "he" ? "סיסמה נוכחית" : "Current Password"}
            type="password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
          />
          <Input
            label={locale === "ar" ? "كلمة المرور الجديدة" : locale === "he" ? "סיסמה חדשה" : "New Password"}
            type="password"
            value={passwords.newPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
          />
          <Input
            label={locale === "ar" ? "تأكيد كلمة المرور" : locale === "he" ? "אימות סיסמה" : "Confirm Password"}
            type="password"
            value={passwords.confirmPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
          />
          <Button type="button" onClick={changePassword}>
            {locale === "ar" ? "تغيير كلمة المرور" : locale === "he" ? "שנה סיסמה" : "Change Password"}
          </Button>
          {passwordMessage ? <p className="text-sm text-gray-600">{passwordMessage}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
