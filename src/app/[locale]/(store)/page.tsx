import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  const t = await getTranslations();
  const isRTL = locale === "ar" || locale === "he";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const categories = [
    { key: "men", image: "/images/categories/men.jpg" },
    { key: "women", image: "/images/categories/women.jpg" },
    { key: "kids", image: "/images/categories/kids.jpg" },
    { key: "shoes", image: "/images/categories/shoes.jpg" },
  ];

  return (
    <div>
      <section className="relative h-[70vh] min-h-[500px] bg-gray-100">
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 to-transparent" />
        <div className="container-store relative flex h-full flex-col items-center justify-center text-center text-white">
          <h1 className="mb-4 text-fib-2xl font-bold">ABOLILA STORE</h1>
          <p className="mb-8 max-w-lg text-fib-lg">
            {locale === "ar"
              ? "اكتشف أحدث صيحات الموضة في الملابس والأحذية"
              : locale === "he"
              ? "גלה את טרנדי האופנה האחרונים בבגדים ונעליים"
              : "Discover the latest fashion trends in clothing and footwear"}
          </p>
          <Link href={`/${locale}/products`}>
            <Button size="lg" className="gap-2">
              {t("nav.products")}
              <Arrow className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      <section className="container-store py-16">
        <h2 className="mb-8 text-center text-fib-xl font-bold">
          {t("nav.categories")}
        </h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.key}
              href={`/${locale}/products?category=${category.key}`}
            >
              <Card className="group overflow-hidden">
                <CardContent className="relative aspect-[3/4] p-0">
                  <div className="absolute inset-0 bg-gray-200" />
                  <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 to-transparent p-6">
                    <h3 className="text-xl font-bold text-white transition-transform group-hover:translate-x-2 rtl:group-hover:-translate-x-2">
                      {t(`categories.${category.key}`)}
                    </h3>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-gray-50 py-16">
        <div className="container-store">
          <h2 className="mb-8 text-center text-fib-xl font-bold">
            {locale === "ar"
              ? "لماذا تختارنا؟"
              : locale === "he"
              ? "למה לבחור בנו?"
              : "Why Choose Us?"}
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                title:
                  locale === "ar"
                    ? "جودة عالية"
                    : locale === "he"
                    ? "איכות גבוהה"
                    : "High Quality",
                description:
                  locale === "ar"
                    ? "منتجات مختارة بعناية لضمان أفضل جودة"
                    : locale === "he"
                    ? "מוצרים נבחרים בקפידה להבטחת האיכות הטובה ביותר"
                    : "Carefully selected products to ensure the best quality",
              },
              {
                title:
                  locale === "ar"
                    ? "توصيل سريع"
                    : locale === "he"
                    ? "משלוח מהיר"
                    : "Fast Delivery",
                description:
                  locale === "ar"
                    ? "توصيل سريع إلى الضفة الغربية والقدس وإسرائيل"
                    : locale === "he"
                    ? "משלוח מהיר לגדה המערבית, ירושלים וישראל"
                    : "Fast delivery to West Bank, Jerusalem, and Israel",
              },
              {
                title:
                  locale === "ar"
                    ? "دفع آمن"
                    : locale === "he"
                    ? "תשלום בטוח"
                    : "Secure Payment",
                description:
                  locale === "ar"
                    ? "الدفع عند الاستلام - بدون مخاطر"
                    : locale === "he"
                    ? "תשלום במזומן בעת המשלוח - ללא סיכון"
                    : "Cash on delivery - no risk",
              },
            ].map((feature, index) => (
              <Card key={index} className="text-center">
                <CardContent className="p-6">
                  <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
