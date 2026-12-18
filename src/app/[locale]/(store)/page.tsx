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
  const storeName = t("common.storeName");
  const isRTL = locale === "ar" || locale === "he";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const categories = [
    { key: "men", image: "/images/categories/men.jpg" },
    { key: "women", image: "/images/categories/women.jpg" },
    { key: "kids", image: "/images/categories/kids.jpg" },
    { key: "shoes", image: "/images/categories/shoes.jpg" },
  ];

  const heroCopy =
    locale === "ar"
      ? "اكتشف أحدث صيحات الموضة في الملابس والأحذية"
      : locale === "he"
        ? "גלה את טרנדי האופנה האחרונים בבגדים ונעליים"
        : "Discover the latest fashion trends in clothing and footwear";

  return (
    <div>
      <section className="relative min-h-[70vh] overflow-hidden bg-neutral-900 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.18), transparent 45%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.12), transparent 40%), linear-gradient(160deg, #111 0%, #2a2a2a 45%, #0a0a0a 100%)",
          }}
        />
        <div className="container-store relative flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
          <p className="mb-3 text-xs uppercase tracking-[0.35em] text-white/70">
            {locale === "ar" ? "متجر ملابس" : locale === "he" ? "חנות אופנה" : "Fashion store"}
          </p>
          <h1 className="font-display mb-4 text-fib-2xl font-bold tracking-tight">
            {storeName}
          </h1>
          <p className="mb-10 max-w-lg text-fib-lg text-white/85">{heroCopy}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href={`/${locale}/products`}>
              <Button
                size="lg"
                className="gap-2 bg-white text-black hover:bg-gray-200"
              >
                {t("nav.products")}
                <Arrow className="h-5 w-5" />
              </Button>
            </Link>
            <Link href={`/${locale}/outfit-builder`}>
              <Button
                size="lg"
                variant="outline"
                className="border-white text-white hover:bg-white hover:text-black"
              >
                {t("nav.outfitBuilder")}
              </Button>
            </Link>
          </div>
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
              href={`/${locale}/category/${category.key}`}
            >
              <Card className="group overflow-hidden border-gray-200 shadow-none">
                <CardContent className="relative aspect-[3/4] p-0">
                  <div className="absolute inset-0 bg-gradient-to-br from-neutral-200 via-neutral-300 to-neutral-500 transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 to-transparent p-6">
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
            ].map((feature) => (
              <div key={feature.title} className="text-center">
                <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
