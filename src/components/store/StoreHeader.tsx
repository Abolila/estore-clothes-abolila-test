"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu, Search, User, X, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/store/language-switcher";
import { CartBadge } from "@/components/store/cart-badge";
import { cn } from "@/lib/utils";

const navItems = [
  { key: "home", href: "" },
  { key: "products", href: "/products" },
  { key: "orders", href: "/order-tracking" },
  { key: "outfitBuilder", href: "/outfit-builder" },
  { key: "lookbook", href: "/lookbook" },
] as const;

interface StoreHeaderProps {
  locale: string;
  storeName: string;
}

export function StoreHeader({ locale, storeName }: StoreHeaderProps) {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="container-store flex h-16 items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label={tCommon("menu")}
          >
            <Menu className="h-6 w-6" />
          </Button>
          <Link
            href={`/${locale}`}
            className="font-display text-xl font-bold tracking-tight md:text-2xl"
          >
            {storeName}
          </Link>
        </div>

        <nav className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => {
            const href = `/${locale}${item.href}`;
            const active =
              item.href === ""
                ? pathname === `/${locale}` || pathname === `/${locale}/`
                : pathname.includes(item.href);
            return (
              <Link
                key={item.key}
                href={href}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-gray-600",
                  active && "font-semibold text-black",
                )}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <Link href={`/${locale}/search`}>
            <Button variant="ghost" size="icon" aria-label={tCommon("search")}>
              <Search className="h-5 w-5" />
            </Button>
          </Link>
          <LanguageSwitcher currentLocale={locale} />
          <Link href={`/${locale}/wishlist`} className="hidden sm:block">
            <Button variant="ghost" size="icon" aria-label={tCommon("wishlistNav")}>
              <Heart className="h-5 w-5" />
            </Button>
          </Link>
          <Link href={`/${locale}/cart`}>
            <CartBadge />
          </Link>
          <Link href={`/${locale}/order-tracking`} className="hidden sm:block">
            <Button variant="ghost" size="icon" aria-label={t("account")}>
              <User className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label={tCommon("close")}
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 start-0 flex w-80 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 p-4">
              <span className="font-display text-xl font-bold">{storeName}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label={tCommon("close")}
              >
                <X className="h-6 w-6" />
              </Button>
            </div>
            <nav className="flex flex-col gap-1 p-4">
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  href={`/${locale}${item.href}`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-4 py-3 text-lg transition-colors hover:bg-gray-100"
                >
                  {t(item.key)}
                </Link>
              ))}
              <Link
                href={`/${locale}/category/men`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-4 py-3 text-lg transition-colors hover:bg-gray-100"
              >
                {t("men")}
              </Link>
              <Link
                href={`/${locale}/category/women`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-4 py-3 text-lg transition-colors hover:bg-gray-100"
              >
                {t("women")}
              </Link>
              <Link
                href={`/${locale}/category/kids`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-4 py-3 text-lg transition-colors hover:bg-gray-100"
              >
                {t("kids")}
              </Link>
              <Link
                href={`/${locale}/category/shoes`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-4 py-3 text-lg transition-colors hover:bg-gray-100"
              >
                {t("shoes")}
              </Link>
              <Link
                href={`/${locale}/wishlist`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-4 py-3 text-lg transition-colors hover:bg-gray-100"
              >
                {tCommon("wishlistNav")}
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
