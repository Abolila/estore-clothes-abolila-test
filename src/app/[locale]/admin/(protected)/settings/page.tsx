import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Store, Truck, Bell, Shield } from "lucide-react";

interface AdminSettingsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminSettingsPage({ params }: AdminSettingsPageProps) {
  const { locale } = await params;
  const t = await getTranslations("admin");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("settings")}</h1>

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
                  {locale === "ar"
                    ? "الإعدادات الأساسية للمتجر"
                    : locale === "he"
                    ? "הגדרות בסיסיות של החנות"
                    : "Basic store settings"}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label={locale === "ar" ? "اسم المتجر" : locale === "he" ? "שם החנות" : "Store Name"}
              defaultValue={locale === "ar" ? "أبوليلى" : locale === "he" ? "אבוליילי" : "AboLila"}
            />
            <Input
              label={locale === "ar" ? "البريد الإلكتروني" : locale === "he" ? "אימייל" : "Email"}
              type="email"
              dir="ltr"
              className="text-start"
              defaultValue="contact@abolila.com"
            />
            <Input
              label={locale === "ar" ? "رقم الهاتف" : locale === "he" ? "מספר טלפון" : "Phone Number"}
              type="tel"
              dir="ltr"
              className="text-start [unicode-bidi:isolate]"
              defaultValue="+970599123456"
            />
            <Button>
              {locale === "ar" ? "حفظ التغييرات" : locale === "he" ? "שמור שינויים" : "Save Changes"}
            </Button>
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
                  {locale === "ar"
                    ? "إعدادات مناطق وأسعار التوصيل"
                    : locale === "he"
                    ? "הגדרות אזורים ומחירי משלוח"
                    : "Delivery zone and pricing settings"}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { name: locale === "ar" ? "الضفة الغربية" : locale === "he" ? "הגדה המערבית" : "West Bank", price: 25, days: "2-3" },
                { name: locale === "ar" ? "القدس" : locale === "he" ? "ירושלים" : "Jerusalem", price: 35, days: "1-2" },
                { name: locale === "ar" ? "إسرائيل" : locale === "he" ? "ישראל" : "Israel", price: 45, days: "3-5" },
              ].map((zone, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <p className="font-medium">{zone.name}</p>
                    <p className="text-sm text-gray-500">
                      {zone.days} {locale === "ar" ? "أيام" : locale === "he" ? "ימים" : "days"}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="font-bold">₪{zone.price}</p>
                    <Button variant="ghost" size="sm">
                      {locale === "ar" ? "تعديل" : locale === "he" ? "ערוך" : "Edit"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5" />
              <div>
                <CardTitle>
                  {locale === "ar" ? "الأمان" : locale === "he" ? "אבטחה" : "Security"}
                </CardTitle>
                <CardDescription>
                  {locale === "ar"
                    ? "إعدادات الأمان والصلاحيات"
                    : locale === "he"
                    ? "הגדרות אבטחה והרשאות"
                    : "Security and permission settings"}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label={locale === "ar" ? "كلمة المرور الحالية" : locale === "he" ? "סיסמה נוכחית" : "Current Password"}
              type="password"
            />
            <Input
              label={locale === "ar" ? "كلمة المرور الجديدة" : locale === "he" ? "סיסמה חדשה" : "New Password"}
              type="password"
            />
            <Input
              label={locale === "ar" ? "تأكيد كلمة المرور" : locale === "he" ? "אימות סיסמה" : "Confirm Password"}
              type="password"
            />
            <Button>
              {locale === "ar" ? "تغيير كلمة المرور" : locale === "he" ? "שנה סיסמה" : "Change Password"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
