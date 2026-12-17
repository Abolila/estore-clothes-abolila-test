'use client';

import { Fragment, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Dialog, Transition } from '@headlessui/react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  TagIcon,
} from '@heroicons/react/24/outline';
import { debounce, normalizeArabic } from '@/lib/utils';

interface SearchResult {
  id: string;
  slug: string;
  name: string;
  image?: string;
  price: number;
  category?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

const RECENT_SEARCHES_KEY = 'abolila_recent_searches';
const MAX_RECENT_SEARCHES = 5;

const categoryFilters = [
  { key: 'men', slug: 'men' },
  { key: 'women', slug: 'women' },
  { key: 'kids', slug: 'kids' },
  { key: 'shoes', slug: 'shoes' },
  { key: 'accessories', slug: 'accessories' },
];

export default function SearchModal({ open, onClose }: Props) {
  const t = useTranslations('search');
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const { locale } = useParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) {
        try {
          setRecentSearches(JSON.parse(saved));
        } catch {}
      }
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
      setResults([]);
      setSelectedCategory(null);
    }
  }, [open]);

  const saveRecentSearch = (term: string) => {
    const normalized = term.trim();
    if (!normalized) return;
    
    const updated = [normalized, ...recentSearches.filter(s => s !== normalized)]
      .slice(0, MAX_RECENT_SEARCHES);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  const fetchResults = useCallback(
    debounce(async (searchQuery: string, category: string | null) => {
      if (!searchQuery.trim()) {
        setResults([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const params = new URLSearchParams({
          search: searchQuery,
          locale: locale as string,
          limit: '6',
        });
        if (category) params.set('category', category);

        const res = await fetch(`/api/products?${params}`);
        const data = await res.json();
        setResults(data.products || []);
      } catch (err) {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300),
    [locale]
  );

  useEffect(() => {
    fetchResults(query, selectedCategory);
  }, [query, selectedCategory, fetchResults]);

  const handleSearch = (term: string) => {
    if (!term.trim()) return;
    saveRecentSearch(term);
    const params = new URLSearchParams({ q: term });
    if (selectedCategory) params.set('category', selectedCategory);
    router.push(`/${locale}/search?${params}`);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query);
  };

  const handleResultClick = (result: SearchResult) => {
    saveRecentSearch(result.name);
    router.push(`/${locale}/products/${result.slug}`);
    onClose();
  };

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-start justify-center p-4 pt-[10vh]">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95 -translate-y-4"
              enterTo="opacity-100 scale-100 translate-y-0"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100 translate-y-0"
              leaveTo="opacity-0 scale-95 -translate-y-4"
            >
              <Dialog.Panel className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
                {/* Search Input */}
                <form onSubmit={handleSubmit} className="relative">
                  <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-400" />
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={tCommon('searchPlaceholder')}
                    className="w-full pl-12 pr-12 py-4 text-lg border-b border-primary-100 focus:outline-none focus:border-primary-300"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-primary-100 rounded-full"
                    >
                      <XMarkIcon className="w-5 h-5 text-primary-400" />
                    </button>
                  )}
                </form>

                {/* Category Quick Filters */}
                <div className="flex items-center gap-2 p-4 border-b border-primary-100 overflow-x-auto scrollbar-hide">
                  <TagIcon className="w-4 h-4 text-primary-400 flex-shrink-0" />
                  {categoryFilters.map((cat) => (
                    <button
                      key={cat.slug}
                      onClick={() => setSelectedCategory(
                        selectedCategory === cat.slug ? null : cat.slug
                      )}
                      className={`px-3 py-1 text-sm rounded-full whitespace-nowrap transition-colors ${
                        selectedCategory === cat.slug
                          ? 'bg-black text-white'
                          : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
                      }`}
                    >
                      {tNav(cat.key)}
                    </button>
                  ))}
                </div>

                <div className="max-h-[60vh] overflow-y-auto">
                  {/* Loading State */}
                  {loading && (
                    <div className="p-8 text-center">
                      <div className="inline-block w-6 h-6 border-2 border-primary-300 border-t-black rounded-full animate-spin" />
                    </div>
                  )}

                  {/* Search Results */}
                  {!loading && query && results.length > 0 && (
                    <div className="p-4">
                      <div className="text-sm text-primary-500 mb-3">
                        {t('resultsFor', { query })}
                      </div>
                      <div className="space-y-2">
                        {results.map((result, index) => (
                          <motion.button
                            key={result.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            onClick={() => handleResultClick(result)}
                            className="w-full flex items-center gap-4 p-3 hover:bg-primary-50 rounded-lg transition-colors text-left"
                          >
                            {result.image && (
                              <div className="w-14 h-14 bg-primary-100 rounded-lg overflow-hidden flex-shrink-0">
                                <img
                                  src={result.image}
                                  alt={result.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{result.name}</div>
                              {result.category && (
                                <div className="text-sm text-primary-500">{result.category}</div>
                              )}
                            </div>
                            <div className="font-semibold">${result.price}</div>
                          </motion.button>
                        ))}
                      </div>
                      <button
                        onClick={() => handleSearch(query)}
                        className="w-full mt-4 py-3 text-center text-sm font-medium hover:bg-primary-50 rounded-lg transition-colors"
                      >
                        View all results for "{query}" →
                      </button>
                    </div>
                  )}

                  {/* No Results */}
                  {!loading && query && results.length === 0 && (
                    <div className="p-8 text-center text-primary-500">
                      {t('noResults', { query })}
                    </div>
                  )}

                  {/* Recent Searches & Trending */}
                  {!query && !loading && (
                    <div className="p-4">
                      {/* Recent Searches */}
                      {recentSearches.length > 0 && (
                        <div className="mb-6">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2 text-sm text-primary-500">
                              <ClockIcon className="w-4 h-4" />
                              Recent Searches
                            </div>
                            <button
                              onClick={clearRecentSearches}
                              className="text-xs text-primary-400 hover:text-primary-600"
                            >
                              Clear all
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {recentSearches.map((term) => (
                              <button
                                key={term}
                                onClick={() => {
                                  setQuery(term);
                                  handleSearch(term);
                                }}
                                className="px-3 py-1.5 bg-primary-100 hover:bg-primary-200 rounded-full text-sm transition-colors"
                              >
                                {term}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Trending */}
                      <div>
                        <div className="flex items-center gap-2 text-sm text-primary-500 mb-3">
                          <ArrowTrendingUpIcon className="w-4 h-4" />
                          {t('trending')}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {['Summer Collection', 'Dresses', 'Sneakers', 'T-Shirts'].map((term) => (
                            <button
                              key={term}
                              onClick={() => {
                                setQuery(term);
                                handleSearch(term);
                              }}
                              className="px-3 py-1.5 border border-primary-200 hover:border-primary-400 rounded-full text-sm transition-colors"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Keyboard Shortcut Hint */}
                <div className="p-3 bg-primary-50 text-center text-xs text-primary-500">
                  Press <kbd className="px-1.5 py-0.5 bg-white rounded border">ESC</kbd> to close
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
