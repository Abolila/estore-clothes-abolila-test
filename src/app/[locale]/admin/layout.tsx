import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Settings,
  BarChart,
  LogOut,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function AdminLayout({
  children,
  params,
}: AdminLayoutProps) {
  const { locale } = await params;
  const t = await getTranslations("admin");

  const navItems = [
    { href: `/${locale}/admin`, icon: LayoutDashboard, label: t("dashboard") },
    { href: `/${locale}/admin/products`, icon: Package, label: t("products") },
    { href: `/${locale}/admin/orders`, icon: ShoppingCart, label: t("orders") },
    { href: `/${locale}/admin/customers`, icon: Users, label: t("customers") },
    { href: `/${locale}/admin/settings`, icon: Settings, label: t("settings") },
  ];

  return (
    <div className="flex min-h-screen">
      <aside className="admin-sidebar hidden lg:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="flex h-16 items-center border-b border-gray-200 px-6">
            <Link href={`/${locale}/admin`} className="text-xl font-bold">
              ABOLILA Admin
            </Link>
          </div>

          <nav className="flex-1 space-y-1 p-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 transition-colors hover:bg-gray-100"
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-gray-200 p-4">
            <Link href={`/${locale}`}>
              <Button variant="ghost" className="w-full justify-start gap-3">
                <LogOut className="h-5 w-5" />
                {locale === "ar"
                  ? "العودة للمتجر"
                  : locale === "he"
                  ? "חזרה לחנות"
                  : "Back to Store"}
              </Button>
            </Link>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
          <Button variant="ghost" size="icon" className="lg:hidden">
            <Menu className="h-6 w-6" />
          </Button>
          <div className="flex-1" />
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">Admin User</span>
          </div>
        </header>

        <main className="flex-1 bg-gray-50 p-6">{children}</main>
      </div>
    </div>
  );
}
