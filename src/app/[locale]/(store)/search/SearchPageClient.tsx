'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

interface SearchPageClientProps {
  locale: string;
  initialQuery?: string;
}

/**
 * Client-side search form for the search page
 */
export default function SearchPageClient({ locale, initialQuery = '' }: SearchPageClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();
  const t = useTranslations('search');
  const tCommon = useTranslations('common');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/${locale}/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl">
      <div className="relative">
        <MagnifyingGlassIcon className="absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tCommon('searchPlaceholder')}
          className="w-full rounded-xl border border-primary-200 py-4 ps-12 pe-28 text-lg focus:border-black focus:outline-none focus:ring-2 focus:ring-black/5"
          autoFocus={!initialQuery}
        />
        <button
          type="submit"
          className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg bg-black px-6 py-2 text-white transition-colors hover:bg-primary-800"
        >
          {tCommon('search')}
        </button>
      </div>
      <p className="mt-3 text-sm text-primary-500">{t('textOrPhoto')}</p>
    </form>
  );
}
