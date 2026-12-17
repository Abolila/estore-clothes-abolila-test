import { getTranslations } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Search, Filter } from "lucide-react";

interface ProductsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; search?: string }>;
}

export default async function ProductsPage({
  params,
  searchParams,
}: ProductsPageProps) {
  const { locale } = await params;
  const { category, search } = await searchParams;
  const t = await getTranslations();

  const categoryOptions = [
    { value: "", label: t("nav.categories") },
    { value: "men", label: t("categories.men") },
    { value: "women", label: t("categories.women") },
    { value: "kids", label: t("categories.kids") },
    { value: "shoes", label: t("categories.shoes") },
  ];

  const sortOptions = [
    { value: "newest", label: locale === "ar" ? "الأحدث" : locale === "he" ? "החדשים" : "Newest" },
    { value: "price-asc", label: locale === "ar" ? "السعر: من الأقل" : locale === "he" ? "מחיר: נמוך לגבוה" : "Price: Low to High" },
    { value: "price-desc", label: locale === "ar" ? "السعر: من الأعلى" : locale === "he" ? "מחיר: גבוה לנמוך" : "Price: High to Low" },
  ];

  return (
    <div className="container-store py-8">
      <div className="mb-8">
        <h1 className="mb-4 text-fib-xl font-bold">{t("nav.products")}</h1>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder={t("common.search")}
              className="ps-10"
              defaultValue={search}
            />
          </div>

          <div className="flex gap-4">
            <Select options={categoryOptions} defaultValue={category || ""} />
            <Select options={sortOptions} />
          </div>
        </div>
      </div>

      <div className="product-grid">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCard key={i} locale={locale} index={i} />
        ))}
      </div>

      <div className="mt-12 flex justify-center">
        <p className="text-gray-500">
          {locale === "ar"
            ? "سيتم إضافة المنتجات قريباً"
            : locale === "he"
            ? "מוצרים יתווספו בקרוב"
            : "Products will be added soon"}
        </p>
      </div>
    </div>
  );
}

async function ProductCard({ locale, index }: { locale: string; index: number }) {
  const t = await getTranslations();
  const isOnSale = index % 3 === 0;

  return (
    <Card className="group overflow-hidden">
      <CardContent className="p-0">
        <div className="relative aspect-[3/4] bg-gray-100">
          {isOnSale && (
            <Badge variant="error" className="absolute start-3 top-3">
              {locale === "ar" ? "تخفيض" : locale === "he" ? "הנחה" : "Sale"}
            </Badge>
          )}
        </div>
        <div className="p-4">
          <h3 className="mb-1 font-medium line-clamp-2">
            {locale === "ar"
              ? "اسم المنتج"
              : locale === "he"
              ? "שם המוצר"
              : "Product Name"}
          </h3>
          <div className="mb-3 flex items-center gap-2">
            <span className="font-bold">₪149</span>
            {isOnSale && (
              <span className="text-sm text-gray-400 line-through">₪199</span>
            )}
          </div>
          <Button variant="outline" className="w-full">
            {t("product.addToCart")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
