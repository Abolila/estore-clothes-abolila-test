import { social } from "@/config/store.config";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StoreHeader } from "@/components/store/StoreHeader";
import ChatWidget from "@/components/ai/ChatWidget";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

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
      <ChatWidget />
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
  const tNav = await getTranslations("nav");

  return (
    <footer className="border-t border-gray-200 bg-gray-50">
      <div className="container-store py-12">
        <div className="grid gap-8 md:grid-cols-5">
          <div>
            <h3 className="font-display mb-4 text-lg font-bold">{storeName}</h3>
            <p className="text-sm text-gray-600">{t("tagline")}</p>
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
                <Link href={`/${locale}/lookbook`} className="hover:text-black">
                  {tNav("lookbook")}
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
            <h4 className="mb-4 font-semibold">{tNav("categories")}</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <Link href={`/${locale}/category/women`} className="hover:text-black">
                  {tNav("women")}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/category/men`} className="hover:text-black">
                  {tNav("men")}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/category/kids`} className="hover:text-black">
                  {tNav("kids")}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/category/shoes`} className="hover:text-black">
                  {tNav("shoes")}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/category/accessories`} className="hover:text-black">
                  {tNav("accessories")}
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
            <p className="text-sm text-gray-600">{t("codOnly")}</p>
            <p className="mt-2 text-sm text-gray-600">{t("deliveryRegions")}</p>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
              {buildWhatsAppUrl("general", locale) && (
                <li>
                  <a href={buildWhatsAppUrl("general", locale)!} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {t("whatsapp")}
                  </a>
                </li>
              )}
              {social.instagram && (
                <li><a href={social.instagram} target="_blank" rel="noopener noreferrer" className="hover:underline">{t("instagram")}</a></li>
              )}
              {social.facebook && (
                <li><a href={social.facebook} target="_blank" rel="noopener noreferrer" className="hover:underline">{t("facebook")}</a></li>
              )}
              {social.tiktok && (
                <li><a href={social.tiktok} target="_blank" rel="noopener noreferrer" className="hover:underline">{t("tiktok")}</a></li>
              )}
            </ul>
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
