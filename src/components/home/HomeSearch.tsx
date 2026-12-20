"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";

export default function HomeSearch({ locale }: { locale: string }) {
  const t = useTranslations("common");
  const router = useRouter();
  const [query, setQuery] = useState("");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      router.push(`/${locale}/search`);
      return;
    }
    router.push(`/${locale}/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <form onSubmit={onSubmit} className="w-full max-w-xl" role="search">
      <label htmlFor="home-search" className="sr-only">
        {t("search")}
      </label>
      <div className="flex min-h-[44px] overflow-hidden rounded-full bg-white text-black shadow-sm">
        <span className="flex items-center ps-4 text-neutral-500">
          <Search className="h-5 w-5" aria-hidden="true" />
        </span>
        <input
          id="home-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none"
        />
        <button
          type="submit"
          className="bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          {t("search")}
        </button>
      </div>
    </form>
  );
}
