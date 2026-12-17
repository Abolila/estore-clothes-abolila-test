import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Plus, Search, MoreHorizontal, Edit, Trash2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminPageGate } from "@/components/admin/AdminPageGate";

interface AdminProductsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminProductsPage({ params }: AdminProductsPageProps) {
  const { locale } = await params;
  const t = await getTranslations("admin");

  const products = [
    { id: "1", name: "قميص أسود كلاسيك", sku: "SH-BLK-001", price: 149, stock: 25, status: "ACTIVE" },
    { id: "2", name: "بنطال جينز أزرق", sku: "PN-BLU-001", price: 199, stock: 18, status: "ACTIVE" },
    { id: "3", name: "فستان صيفي", sku: "DR-WHT-001", price: 249, stock: 0, status: "DRAFT" },
    { id: "4", name: "حذاء رياضي", sku: "SH-SPT-001", price: 299, stock: 12, status: "ACTIVE" },
    { id: "5", name: "جاكيت شتوي", sku: "JK-BLK-001", price: 449, stock: 8, status: "ARCHIVED" },
  ];

  const statusBadge: Record<string, { variant: "default" | "secondary" | "outline"; label: string }> = {
    ACTIVE: { variant: "default", label: locale === "ar" ? "نشط" : locale === "he" ? "פעיל" : "Active" },
    DRAFT: { variant: "secondary", label: locale === "ar" ? "مسودة" : locale === "he" ? "טיוטה" : "Draft" },
    ARCHIVED: { variant: "outline", label: locale === "ar" ? "مؤرشف" : locale === "he" ? "בארכיון" : "Archived" },
  };

  return (
    <AdminPageGate locale={locale} route="products">
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">{t("products")}</h1>
        <Button className="gap-2">
          <Plus className="h-5 w-5" />
          {locale === "ar" ? "إضافة منتج" : locale === "he" ? "הוסף מוצר" : "Add Product"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>{locale === "ar" ? "قائمة المنتجات" : locale === "he" ? "רשימת מוצרים" : "Product List"}</CardTitle>
            <div className="relative w-full sm:w-64">
              <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input placeholder={locale === "ar" ? "بحث..." : locale === "he" ? "חיפוש..." : "Search..."} className="ps-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-start">
                  <th className="pb-3 font-medium">{locale === "ar" ? "المنتج" : locale === "he" ? "מוצר" : "Product"}</th>
                  <th className="pb-3 font-medium">SKU</th>
                  <th className="pb-3 font-medium">{locale === "ar" ? "السعر" : locale === "he" ? "מחיר" : "Price"}</th>
                  <th className="pb-3 font-medium">{locale === "ar" ? "المخزون" : locale === "he" ? "מלאי" : "Stock"}</th>
                  <th className="pb-3 font-medium">{locale === "ar" ? "الحالة" : locale === "he" ? "סטטוס" : "Status"}</th>
                  <th className="pb-3 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded bg-gray-100" />
                        <span className="font-medium">{product.name}</span>
                      </div>
                    </td>
                    <td className="py-4 text-gray-500">{product.sku}</td>
                    <td className="py-4">₪{product.price}</td>
                    <td className="py-4">
                      <span className={product.stock === 0 ? "text-red-600" : ""}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="py-4">
                      <Badge variant={statusBadge[product.status].variant}>
                        {statusBadge[product.status].label}
                      </Badge>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-600 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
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
