import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("nav");
  const tTrack = await getTranslations("orderTracking");
  const copy =
    locale === "ar"
      ? {
          intro: "تتبّع طلب دفع عند الاستلام، أو افتح السلة وقائمة الأمنيات المحفوظة على هذا الجهاز.",
          cart: "السلة",
          wishlist: "قائمة الأمنيات",
        }
      : locale === "he"
        ? {
            intro: "עקבו אחרי הזמנת מזומן במסירה, או פתחו את העגלה ורשימת המשאלות השמורות במכשיר זה.",
            cart: "עגלה",
            wishlist: "רשימת משאלות",
          }
        : {
            intro: "Track a cash-on-delivery order, or open the cart and wishlist saved on this device.",
            cart: "Cart",
            wishlist: "Wishlist",
          };

  return (
    <div className="container-store py-[55px]">
      <h1 className="text-fib-xl font-bold">{t("account")}</h1>
      <p className="mt-3 max-w-xl text-gray-600">{copy.intro}</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        <li>
          <Link href={`/${locale}/order-tracking`} className="block rounded-lg border border-gray-200 p-4 font-medium hover:bg-gray-50">
            {tTrack("title")}
          </Link>
        </li>
        <li>
          <Link href={`/${locale}/wishlist`} className="block rounded-lg border border-gray-200 p-4 font-medium hover:bg-gray-50">
            {copy.wishlist}
          </Link>
        </li>
        <li>
          <Link href={`/${locale}/cart`} className="block rounded-lg border border-gray-200 p-4 font-medium hover:bg-gray-50">
            {copy.cart}
          </Link>
        </li>
      </ul>
    </div>
  );
}
