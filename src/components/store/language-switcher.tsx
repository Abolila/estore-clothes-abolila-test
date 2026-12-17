"use client";

import { usePathname, useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { locales, localeNames, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

interface LanguageSwitcherProps {
  currentLocale: string;
}

export function LanguageSwitcher({ currentLocale }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLocaleChange = (newLocale: Locale) => {
    const segments = pathname.split("/");
    segments[1] = newLocale;
    router.push(segments.join("/"));
  };

  return (
    <div className="relative group">
      <Button variant="ghost" size="icon">
        <Globe className="h-5 w-5" />
        <span className="sr-only">Change language</span>
      </Button>
      <div className="absolute end-0 top-full z-50 hidden min-w-[120px] rounded-md border border-gray-200 bg-white py-1 shadow-lg group-hover:block">
        {locales.map((locale) => (
          <button
            key={locale}
            onClick={() => handleLocaleChange(locale)}
            className={`block w-full px-4 py-2 text-start text-sm transition-colors hover:bg-gray-100 ${
              locale === currentLocale ? "font-bold" : ""
            }`}
          >
            {localeNames[locale]}
          </button>
        ))}
      </div>
    </div>
  );
}
