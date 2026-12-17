import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ShoppingCart,
  Package,
  Users,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { AdminPageGate } from "@/components/admin/AdminPageGate";

interface AdminDashboardProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminDashboard({ params }: AdminDashboardProps) {
  const { locale } = await params;
  const t = await getTranslations("admin");

  const stats = [
    {
      title: locale === "ar" ? "إجمالي المبيعات" : locale === "he" ? "סה\"כ מכירות" : "Total Sales",
      value: "₪12,450",
      change: "+12.5%",
      trend: "up",
      icon: TrendingUp,
    },
    {
      title: t("orders"),
      value: "156",
      change: "+8.2%",
      trend: "up",
      icon: ShoppingCart,
    },
    {
      title: t("products"),
      value: "89",
      change: "+3",
      trend: "up",
      icon: Package,
    },
    {
      title: t("customers"),
      value: "1,234",
      change: "-2.1%",
      trend: "down",
      icon: Users,
    },
  ];

  const recentOrders = [
    { id: "AB-XYZ123-ABC", customer: "أحمد محمد", total: "₪349", status: "pending" },
    { id: "AB-XYZ124-DEF", customer: "سارة أحمد", total: "₪189", status: "processing" },
    { id: "AB-XYZ125-GHI", customer: "محمد علي", total: "₪529", status: "shipped" },
    { id: "AB-XYZ126-JKL", customer: "فاطمة حسن", total: "₪275", status: "delivered" },
  ];

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    processing: "bg-purple-100 text-purple-800",
    shipped: "bg-indigo-100 text-indigo-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  return (
    <AdminPageGate locale={locale} route="dashboard">
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("dashboard")}</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          const TrendIcon = stat.trend === "up" ? ArrowUpRight : ArrowDownRight;
          const trendColor = stat.trend === "up" ? "text-green-600" : "text-red-600";

          return (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{stat.title}</p>
                    <p className="mt-1 text-2xl font-bold">{stat.value}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                    <Icon className="h-6 w-6 text-gray-600" />
                  </div>
                </div>
                <div className={`mt-2 flex items-center text-sm ${trendColor}`}>
                  <TrendIcon className="h-4 w-4" />
                  <span>{stat.change}</span>
                  <span className="ms-1 text-gray-500">
                    {locale === "ar"
                      ? "من الشهر الماضي"
                      : locale === "he"
                      ? "מהחודש שעבר"
                      : "from last month"}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {locale === "ar"
                ? "الطلبات الأخيرة"
                : locale === "he"
                ? "הזמנות אחרונות"
                : "Recent Orders"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
                >
                  <div>
                    <p className="font-medium">{order.id}</p>
                    <p className="text-sm text-gray-500">{order.customer}</p>
                  </div>
                  <div className="text-end">
                    <p className="font-bold">{order.total}</p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs ${
                        statusColors[order.status]
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {locale === "ar"
                ? "المنتجات الأكثر مبيعاً"
                : locale === "he"
                ? "המוצרים הנמכרים ביותר"
                : "Top Selling Products"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 rounded-lg border border-gray-200 p-4"
                >
                  <div className="h-12 w-12 rounded bg-gray-100" />
                  <div className="flex-1">
                    <p className="font-medium">Product Name {i}</p>
                    <p className="text-sm text-gray-500">
                      {locale === "ar"
                        ? `${50 - i * 10} عملية بيع`
                        : locale === "he"
                        ? `${50 - i * 10} מכירות`
                        : `${50 - i * 10} sales`}
                    </p>
                  </div>
                  <p className="font-bold">₪{149 + i * 50}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
    </AdminPageGate>
  );
}
