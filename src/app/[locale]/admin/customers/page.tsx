import { getTranslations } from "next-intl/server";
import { Search, Eye, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminCustomersPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminCustomersPage({ params }: AdminCustomersPageProps) {
  const { locale } = await params;
  const t = await getTranslations("admin");

  const customers = [
    { id: "1", name: "أحمد محمد", email: "ahmed@example.com", phone: "+970599123456", orders: 5, total: 1245 },
    { id: "2", name: "سارة أحمد", email: "sara@example.com", phone: "+972501234567", orders: 3, total: 789 },
    { id: "3", name: "محمد علي", email: "mohammed@example.com", phone: "+970599234567", orders: 8, total: 2340 },
    { id: "4", name: "فاطمة حسن", email: "fatima@example.com", phone: "+970599345678", orders: 2, total: 450 },
    { id: "5", name: "خالد محمود", email: "khaled@example.com", phone: "+972521234567", orders: 12, total: 4567 },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("customers")}</h1>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>
              {locale === "ar" ? "قائمة العملاء" : locale === "he" ? "רשימת לקוחות" : "Customer List"}
            </CardTitle>
            <div className="relative w-full sm:w-64">
              <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder={locale === "ar" ? "بحث..." : locale === "he" ? "חיפוש..." : "Search..."}
                className="ps-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-start">
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "العميل" : locale === "he" ? "לקוח" : "Customer"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "البريد الإلكتروني" : locale === "he" ? "אימייל" : "Email"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "الهاتف" : locale === "he" ? "טלפון" : "Phone"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "الطلبات" : locale === "he" ? "הזמנות" : "Orders"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "إجمالي الإنفاق" : locale === "he" ? "סה\"כ הוצאות" : "Total Spent"}
                  </th>
                  <th className="pb-3 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 font-medium">
                          {customer.name.charAt(0)}
                        </div>
                        <span className="font-medium">{customer.name}</span>
                      </div>
                    </td>
                    <td className="py-4 text-gray-500">{customer.email}</td>
                    <td className="py-4 text-gray-500">{customer.phone}</td>
                    <td className="py-4">{customer.orders}</td>
                    <td className="py-4 font-bold">₪{customer.total}</td>
                    <td className="py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Mail className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
