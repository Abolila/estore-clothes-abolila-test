'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/${locale}/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for products..."
          className="w-full pl-12 pr-4 py-4 text-lg border border-primary-200 rounded-xl focus:outline-none focus:border-black focus:ring-2 focus:ring-black/5"
          autoFocus
        />
        <button
          type="submit"
          className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2 bg-black text-white rounded-lg hover:bg-primary-800 transition-colors"
        >
          Search
        </button>
      </div>
    </form>
  );
}
