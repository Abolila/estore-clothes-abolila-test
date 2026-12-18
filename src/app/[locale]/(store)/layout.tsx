import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StoreHeader } from "@/components/store/StoreHeader";

interface StoreLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function StoreLayout({
  children,
  params,
}: StoreLayoutProps) {
  const { locale } = await params;
  const tCommon = await getTranslations("common");
  const storeName = tCommon("storeName");

  return (
    <div className="flex min-h-screen flex-col bg-white text-black">
      <StoreHeader locale={locale} storeName={storeName} />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} storeName={storeName} />
    </div>
  );
}

async function Footer({
  locale,
  storeName,
}: {
  locale: string;
  storeName: string;
}) {
  const t = await getTranslations("footer");

  return (
    <footer className="border-t border-gray-200 bg-gray-50">
      <div className="container-store py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <h3 className="font-display mb-4 text-lg font-bold">{storeName}</h3>
            <p className="text-sm text-gray-600">
              {locale === "ar"
                ? "متجر أبوليلى للملابس والأحذية"
                : locale === "he"
                  ? "חנות אבוליילי לבגדים ונעליים"
                  : "AboLila clothing and footwear store"}
            </p>
          </div>
          <div>
            <h4 className="mb-4 font-semibold">{t("aboutUs")}</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <Link href={`/${locale}/contact`} className="hover:text-black">
                  {t("contactUs")}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/returns`} className="hover:text-black">
                  {t("returns")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold">{t("termsOfService")}</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <Link href={`/${locale}/privacy`} className="hover:text-black">
                  {t("privacyPolicy")}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/terms`} className="hover:text-black">
                  {t("termsOfService")}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/shipping`} className="hover:text-black">
                  {t("shipping")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold">{t("followUs")}</h4>
            <p className="text-sm text-gray-600">
              {locale === "ar"
                ? "الدفع عند الاستلام فقط"
                : locale === "he"
                  ? "תשלום במזומן בעת המסירה בלבד"
                  : "Cash on delivery only"}
            </p>
          </div>
        </div>
        <div className="mt-8 border-t border-gray-200 pt-8 text-center text-sm text-gray-600">
          <p>
            © {new Date().getFullYear()} {storeName}. {t("allRightsReserved")}
          </p>
        </div>
      </div>
    </footer>
  );
}
