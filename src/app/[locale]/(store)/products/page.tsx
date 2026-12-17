import { getTranslations } from "next-intl/server";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { publishedProductWhere } from "@/lib/product-queries";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/product/ProductCard";

interface ProductsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; search?: string; sort?: string }>;
}

export default async function ProductsPage({
  params,
  searchParams,
}: ProductsPageProps) {
  const { locale } = await params;
  const { category, search, sort } = await searchParams;
  const t = await getTranslations();

  const categoryOptions = [
    { value: "", label: t("nav.categories") },
    { value: "men", label: t("categories.men") },
    { value: "women", label: t("categories.women") },
    { value: "kids", label: t("categories.kids") },
    { value: "shoes", label: t("categories.shoes") },
  ];

  const sortOptions = [
    {
      value: "newest",
      label:
        locale === "ar" ? "الأحدث" : locale === "he" ? "החדשים" : "Newest",
    },
    {
      value: "price-asc",
      label:
        locale === "ar"
          ? "السعر: من الأقل"
          : locale === "he"
            ? "מחיר: נמוך לגבוה"
            : "Price: Low to High",
    },
    {
      value: "price-desc",
      label:
        locale === "ar"
          ? "السعر: من الأعلى"
          : locale === "he"
            ? "מחיר: גבוה לנמוך"
            : "Price: High to Low",
    },
  ];

  const where = { ...publishedProductWhere };

  if (category) {
    const cat = await prisma.category.findUnique({ where: { slug: category } });
    if (cat) where.categoryId = cat.id;
  }

  if (search?.trim()) {
    where.translations = {
      some: {
        locale,
        name: { contains: search.trim(), mode: "insensitive" },
      },
    };
  }

  let orderBy: { createdAt?: "desc"; price?: "asc" | "desc" } = {
    createdAt: "desc",
  };
  if (sort === "price-asc") orderBy = { price: "asc" };
  if (sort === "price-desc") orderBy = { price: "desc" };

  const products = await prisma.product.findMany({
    where,
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: "asc" }, take: 2 },
      variants: true,
    },
    orderBy,
    take: 48,
  });

  const serialized = products.map((p) => ({
    ...p,
    price: Number(p.price),
    comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
  }));

  return (
    <div className="container-store py-8">
      <div className="mb-8">
        <h1 className="mb-4 text-fib-xl font-bold">{t("nav.products")}</h1>

        <form className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <Input
              name="search"
              placeholder={t("common.search")}
              className="ps-10"
              defaultValue={search}
            />
          </div>

          <div className="flex gap-4">
            <Select name="category" options={categoryOptions} defaultValue={category || ""} />
            <Select name="sort" options={sortOptions} defaultValue={sort || "newest"} />
            <Button type="submit" variant="outline">
              {t("common.filter")}
            </Button>
          </div>
        </form>
      </div>

      {serialized.length === 0 ? (
        <p className="text-center text-gray-500">
          {locale === "ar"
            ? "لا توجد منتجات مطابقة حالياً"
            : locale === "he"
              ? "אין מוצרים תואמים כרגע"
              : "No matching products yet"}
        </p>
      ) : (
        <div className="product-grid">
          {serialized.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              locale={locale}
              animationDelay={index * 40}
            />
          ))}
        </div>
      )}

      <p className="mt-8 text-center text-sm text-gray-500">
        {locale === "ar"
          ? "الدفع عند الاستلام فقط — أبوليلى"
          : locale === "he"
            ? "תשלום במזומן בעת המסירה בלבד — אבוליילי"
            : "Cash on delivery only — AboLila"}
      </p>
    </div>
  );
}