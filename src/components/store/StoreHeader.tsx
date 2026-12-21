"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu, Search, User, X, Heart, ShoppingCart, Camera } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/store/language-switcher";
import { useCart } from "@/lib/cart-context";
import { cn } from "@/lib/utils";

const navItems = [
  { key: "home", href: "" },
  { key: "products", href: "/products" },
  { key: "orders", href: "/order-tracking" },
  { key: "outfitBuilder", href: "/outfit-builder" },
  { key: "lookbook", href: "/lookbook" },
] as const;

const categoryItems = [
  { key: "men", href: "/category/men" },
  { key: "women", href: "/category/women" },
  { key: "kids", href: "/category/kids" },
  { key: "shoes", href: "/category/shoes" },
] as const;

const iconLinkClass = cn(
  buttonVariants({ variant: "ghost", size: "icon" }),
  "relative text-black",
);

const drawerLinkClass =
  "block min-h-[44px] rounded-lg px-4 py-3 text-lg text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

interface StoreHeaderProps {
  locale: string;
  storeName: string;
}

export function StoreHeader({ locale, storeName }: StoreHeaderProps) {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const { itemCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      {/*
        Do not put backdrop-blur / filter on this sticky header while a fixed
        drawer is a descendant — that creates a containing block and clips the
        drawer to the 64px bar (unreadable + dead clicks). Drawer is a sibling.
      */}
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white text-black">
        <div className="container-store relative z-10 flex h-16 items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-black lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={tCommon("menu")}
              aria-expanded={mobileOpen}
              aria-controls="store-mobile-drawer"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </Button>
            <Link
              href={`/${locale}`}
              className="font-display text-xl font-bold tracking-tight text-black md:text-2xl"
            >
              {storeName}
            </Link>
          </div>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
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
                    "text-sm font-medium text-black transition-colors hover:text-gray-600",
                    active && "font-semibold",
                  )}
                >
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>

          <form
            action={`/${locale}/search`}
            method="get"
            role="search"
            className="relative hidden min-w-0 flex-1 max-w-xs md:block"
          >
            <label htmlFor="header-search" className="sr-only">
              {tCommon("search")}
            </label>
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" aria-hidden="true" />
            <input
              id="header-search"
              type="search"
              name="q"
              placeholder={tCommon("searchPlaceholder")}
              className="h-10 w-full rounded-full border border-neutral-300 bg-neutral-50 ps-9 pe-3 text-sm outline-none focus:border-black"
            />
          </form>

          {/* Plain Links — nested <button> inside <a> breaks clicks in browsers */}
          <div className="relative z-10 flex items-center gap-1">
            <Link
              href={`/${locale}/search`}
              className={cn(iconLinkClass, "md:hidden")}
              aria-label={tCommon("search")}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/search?photo=1`}
              className={iconLinkClass}
              aria-label={tCommon("searchByPhoto")}
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
            </Link>
            <LanguageSwitcher currentLocale={locale} />
            <Link
              href={`/${locale}/wishlist`}
              className={cn(iconLinkClass, "hidden sm:inline-flex")}
              aria-label={tCommon("wishlistNav")}
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/cart`}
              className={iconLinkClass}
              aria-label={tCommon("cart")}
            >
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              {itemCount > 0 && (
                <span className="absolute -end-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black text-xs font-bold text-white">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </Link>
            <Link
              href={`/${locale}/account`}
              className={cn(iconLinkClass, "hidden sm:inline-flex")}
              aria-label={t("account")}
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div
          id="store-mobile-drawer"
          className="fixed inset-0 z-[100] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={tCommon("menu")}
        >
          <button
            type="button"
            className="absolute inset-0 z-0 bg-black/60"
            aria-label={tCommon("close")}
            onClick={closeMobile}
          />
          {/* Dark monochrome drawer: white text on near-black (≥4.5:1) */}
          <div className="absolute inset-y-0 start-0 z-10 flex w-80 max-w-[85vw] flex-col border-e border-white/15 bg-neutral-950 text-white shadow-xl">
            <div className="flex items-center justify-between border-b border-white/15 p-4">
              <span className="font-display text-xl font-bold text-white">
                {storeName}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/10 hover:text-white"
                onClick={closeMobile}
                aria-label={tCommon("close")}
              >
                <X className="h-6 w-6" aria-hidden="true" />
              </Button>
            </div>
            <nav
              className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
              aria-label={tCommon("menu")}
            >
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  href={`/${locale}${item.href}`}
                  onClick={closeMobile}
                  className={drawerLinkClass}
                >
                  {t(item.key)}
                </Link>
              ))}
              {categoryItems.map((item) => (
                <Link
                  key={item.key}
                  href={`/${locale}${item.href}`}
                  onClick={closeMobile}
                  className={drawerLinkClass}
                >
                  {t(item.key)}
                </Link>
              ))}
              <Link
                href={`/${locale}/account`}
                onClick={closeMobile}
                className={drawerLinkClass}
              >
                {t("account")}
              </Link>
              <Link
                href={`/${locale}/wishlist`}
                onClick={closeMobile}
                className={drawerLinkClass}
              >
                {tCommon("wishlistNav")}
              </Link>
              <Link
                href={`/${locale}/search`}
                onClick={closeMobile}
                className={drawerLinkClass}
              >
                {tCommon("search")}
              </Link>
              <Link
                href={`/${locale}/search?photo=1`}
                onClick={closeMobile}
                className={drawerLinkClass}
              >
                {tCommon("searchByPhoto")}
              </Link>
              <Link
                href={`/${locale}/cart`}
                onClick={closeMobile}
                className={drawerLinkClass}
              >
                {tCommon("cart")}
                {itemCount > 0 ? ` (${itemCount})` : ""}
              </Link>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
