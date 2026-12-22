"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { locales, localeNames, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

interface LanguageSwitcherProps {
  currentLocale: string;
  tone?: "light" | "dark";
}

/** Opens on tap/click (works on touch + keyboard), closes on outside click or Escape. */
export function LanguageSwitcher({ currentLocale, tone = "light" }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleLocaleChange = (newLocale: Locale) => {
    const segments = pathname.split("/");
    segments[1] = newLocale;
    setOpen(false);
    router.push(segments.join("/"));
  };

  return (
    <div className="relative" ref={ref}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={tone === "dark" ? "text-white hover:bg-white/10 hover:text-white" : undefined}
        aria-label={t("changeLanguage")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Globe className="h-5 w-5" />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute end-0 top-full z-50 mt-1 min-w-[140px] rounded-md border border-gray-200 bg-white py-1 text-black shadow-lg"
        >
          {locales.map((locale) => (
            <button
              key={locale}
              type="button"
              role="menuitem"
              onClick={() => handleLocaleChange(locale)}
              className={`block min-h-[44px] w-full px-4 py-2 text-start text-sm transition-colors hover:bg-gray-100 ${
                locale === currentLocale ? "font-bold" : ""
              }`}
            >
              {localeNames[locale]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
