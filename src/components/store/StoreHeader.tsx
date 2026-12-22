"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu, Search, User, X, Heart, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/store/language-switcher";
import { useCart } from "@/lib/cart-context";
import { cn } from "@/lib/utils";

const departmentItems = [
  { key: "women", href: "/category/women" },
  { key: "men", href: "/category/men" },
  { key: "kids", href: "/category/kids" },
  { key: "shoes", href: "/category/shoes" },
  { key: "offers", href: "/products?onSale=true" },
] as const;

const extraNavItems = [
  { key: "home", href: "" },
  { key: "products", href: "/products" },
  { key: "orders", href: "/order-tracking" },
  { key: "outfitBuilder", href: "/outfit-builder" },
  { key: "lookbook", href: "/lookbook" },
] as const;

const iconLinkClass =
  "relative inline-flex h-11 w-11 items-center justify-center rounded-md text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const drawerLinkClass =
  "flex min-h-[44px] items-center rounded-lg px-2 py-3 text-lg text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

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
  const brandTracking = locale === "en" ? "tracking-tight" : "tracking-normal";

  return (
    <>
      {/*
        Do not put backdrop-blur / filter on this sticky header while a fixed
        drawer is a descendant — that creates a containing block and clips the
        drawer to the header. Drawer is a sibling.
      */}
      <header className="sticky top-0 z-50 bg-neutral-950 text-white">
        <div className="container-store flex items-center justify-between gap-3 py-3 md:py-3.5">
          <div className="flex min-w-0 items-center gap-2 lg:gap-5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-white hover:bg-white/10 hover:text-white lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={tCommon("menu")}
              aria-expanded={mobileOpen}
              aria-controls="store-mobile-drawer"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </Button>
            <Link
              href={`/${locale}`}
              className={cn(
                "font-display inline-block max-w-full shrink-0 text-xl font-bold text-white md:text-2xl",
                brandTracking,
              )}
            >
              {storeName}
            </Link>
            <nav
              className="hidden min-w-0 flex-nowrap items-center gap-5 lg:flex"
              aria-label="Primary"
            >
              {departmentItems.map((item) => {
                const href = `/${locale}${item.href}`;
                const pathOnly = item.href.split("?")[0];
                const active = pathname.includes(pathOnly);
                return (
                  <Link
                    key={item.key}
                    href={href}
                    className={cn(
                      "shrink-0 whitespace-nowrap text-[11px] font-semibold text-white/90 transition-colors hover:text-white",
                      locale === "en"
                        ? "uppercase tracking-[0.18em]"
                        : "tracking-normal",
                      active && "text-white underline decoration-white/70 underline-offset-4",
                    )}
                  >
                    {t(item.key)}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="relative z-10 flex shrink-0 items-center gap-1">
            <Link
              href={`/${locale}/search`}
              className={iconLinkClass}
              aria-label={tCommon("search")}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </Link>
            <LanguageSwitcher currentLocale={locale} tone="dark" />
            <Link
              href={`/${locale}/cart`}
              className={iconLinkClass}
              aria-label={tCommon("cart")}
            >
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              {itemCount > 0 && (
                <span className="absolute -end-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold text-black">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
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
          <div className="absolute inset-y-0 start-0 z-10 flex w-80 max-w-[85vw] flex-col border-e border-white/15 bg-neutral-950 text-white shadow-xl">
            <div className="flex items-center justify-between border-b border-white/15 p-4">
              <span className={cn("font-display text-xl font-bold text-white", brandTracking)}>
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
              className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 py-4"
              aria-label={tCommon("menu")}
            >
              {departmentItems.map((item) => (
                <Link
                  key={item.key}
                  href={`/${locale}${item.href}`}
                  onClick={closeMobile}
                  className={drawerLinkClass}
                >
                  {t(item.key)}
                </Link>
              ))}
              {extraNavItems.map((item) => (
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
                <span className="inline-flex items-center gap-2">
                  <User className="h-4 w-4" aria-hidden="true" />
                  {t("account")}
                </span>
              </Link>
              <Link
                href={`/${locale}/wishlist`}
                onClick={closeMobile}
                className={drawerLinkClass}
              >
                <span className="inline-flex items-center gap-2">
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  {tCommon("wishlistNav")}
                </span>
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
