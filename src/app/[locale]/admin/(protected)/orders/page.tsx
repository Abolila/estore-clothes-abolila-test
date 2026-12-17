import { getTranslations } from "next-intl/server";
import { Search, Filter, Eye, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminPageGate } from "@/components/admin/AdminPageGate";

interface AdminOrdersPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminOrdersPage({ params }: AdminOrdersPageProps) {
  const { locale } = await params;
  const t = await getTranslations("admin");
  const tStatus = await getTranslations("orderTracking.status");

  const orders = [
    { id: "AB-XYZ123-ABC", customer: "أحمد محمد", phone: "+970599123456", total: 349, items: 3, status: "PENDING", date: "2024-01-15" },
    { id: "AB-XYZ124-DEF", customer: "سارة أحمد", phone: "+972501234567", total: 189, items: 1, status: "CONFIRMED", date: "2024-01-15" },
    { id: "AB-XYZ125-GHI", customer: "محمد علي", phone: "+970599234567", total: 529, items: 4, status: "PROCESSING", date: "2024-01-14" },
    { id: "AB-XYZ126-JKL", customer: "فاطمة حسن", phone: "+970599345678", total: 275, items: 2, status: "SHIPPED", date: "2024-01-14" },
    { id: "AB-XYZ127-MNO", customer: "خالد محمود", phone: "+972521234567", total: 199, items: 1, status: "DELIVERED", date: "2024-01-13" },
  ];

  const statusBadge: Record<string, { variant: "default" | "secondary" | "success" | "warning" | "error" | "info"; label: string }> = {
    PENDING: { variant: "warning", label: tStatus("pending") },
    CONFIRMED: { variant: "info", label: tStatus("confirmed") },
    PROCESSING: { variant: "secondary", label: tStatus("processing") },
    SHIPPED: { variant: "default", label: tStatus("shipped") },
    DELIVERED: { variant: "success", label: tStatus("delivered") },
    CANCELLED: { variant: "error", label: tStatus("cancelled") },
  };

  const statusOptions = [
    { value: "", label: locale === "ar" ? "كل الحالات" : locale === "he" ? "כל הסטטוסים" : "All Statuses" },
    { value: "PENDING", label: tStatus("pending") },
    { value: "CONFIRMED", label: tStatus("confirmed") },
    { value: "PROCESSING", label: tStatus("processing") },
    { value: "SHIPPED", label: tStatus("shipped") },
    { value: "DELIVERED", label: tStatus("delivered") },
    { value: "CANCELLED", label: tStatus("cancelled") },
  ];

  return (
    <AdminPageGate locale={locale} route="orders">
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("orders")}</h1>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>
              {locale === "ar" ? "قائمة الطلبات" : locale === "he" ? "רשימת הזמנות" : "Order List"}
            </CardTitle>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder={locale === "ar" ? "بحث برقم الطلب..." : locale === "he" ? "חפש לפי מספר הזמנה..." : "Search by order number..."}
                  className="ps-9"
                />
              </div>
              <Select options={statusOptions} className="w-full sm:w-40" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-start">
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "رقم الطلب" : locale === "he" ? "מספר הזמנה" : "Order #"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "العميل" : locale === "he" ? "לקוח" : "Customer"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "المجموع" : locale === "he" ? "סה\"כ" : "Total"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "الحالة" : locale === "he" ? "סטטוס" : "Status"}
                  </th>
                  <th className="pb-3 font-medium">
                    {locale === "ar" ? "التاريخ" : locale === "he" ? "תאריך" : "Date"}
                  </th>
                  <th className="pb-3 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-4 font-medium">{order.id}</td>
                    <td className="py-4">
                      <div>
                        <p>{order.customer}</p>
                        <p className="text-sm text-gray-500">{order.phone}</p>
                      </div>
                    </td>
                    <td className="py-4">
                      <div>
                        <p className="font-bold">₪{order.total}</p>
                        <p className="text-sm text-gray-500">
                          {order.items} {locale === "ar" ? "منتجات" : locale === "he" ? "פריטים" : "items"}
                        </p>
                      </div>
                    </td>
                    <td className="py-4">
                      <Badge variant={statusBadge[order.status].variant}>
                        {statusBadge[order.status].label}
                      </Badge>
                    </td>
                    <td className="py-4 text-gray-500">{order.date}</td>
                    <td className="py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Printer className="h-4 w-4" />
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
    </AdminPageGate>
  );
}
