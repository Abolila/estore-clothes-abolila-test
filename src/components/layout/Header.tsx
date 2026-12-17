'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bars3Icon,
  XMarkIcon,
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  HeartIcon,
} from '@heroicons/react/24/outline';
import CartBadge from './CartBadge';
import SearchModal from '@/components/search/SearchModal';
import LocaleSwitcher from './LocaleSwitcher';
import { cn } from '@/lib/utils';

const navItems = [
  { key: 'men', href: '/category/men' },
  { key: 'women', href: '/category/women' },
  { key: 'kids', href: '/category/kids' },
  { key: 'shoes', href: '/category/shoes' },
  { key: 'accessories', href: '/category/accessories' },
  { key: 'outfitBuilder', href: '/outfit-builder', highlight: true },
];

export default function Header() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const storeName = tCommon('storeName');
  const { locale } = useParams();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 bg-white border-b border-primary-100">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 -ml-2 hover:bg-primary-100 rounded-lg transition-colors"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={tCommon('menu')}
            >
              <Bars3Icon className="w-6 h-6" />
            </button>

            {/* Logo */}
            <Link
              href={`/${locale}`}
              className="font-display text-2xl md:text-3xl tracking-tight hover:opacity-80 transition-opacity"
            >
              {storeName}
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-[21px]">
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  href={`/${locale}${item.href}`}
                  className={cn(
                    'text-sm uppercase tracking-wider link-underline py-2',
                    pathname.includes(item.href) && 'font-semibold',
                    'highlight' in item && item.highlight && 'font-semibold'
                  )}
                >
                  {t(item.key)}
                </Link>
              ))}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSearchOpen(true)}
                className="p-2 hover:bg-primary-100 rounded-lg transition-colors"
                aria-label={tCommon('search')}
              >
                <MagnifyingGlassIcon className="w-5 h-5" />
              </button>

              <LocaleSwitcher />

              <Link
                href={`/${locale}/wishlist`}
                className="p-2 hover:bg-primary-100 rounded-lg transition-colors"
                aria-label={tCommon('wishlistNav')}
              >
                <HeartIcon className="w-5 h-5" />
              </Link>

              <Link
                href={`/${locale}/cart`}
                className="p-2 hover:bg-primary-100 rounded-lg transition-colors relative"
                aria-label={tCommon('cart')}
              >
                <ShoppingBagIcon className="w-5 h-5" />
                <CartBadge />
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 z-50"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'tween', duration: 0.3 }}
                className="fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] bg-white z-50 shadow-xl"
              >
                <div className="flex items-center justify-between p-4 border-b">
                  <span className="font-display text-xl">{storeName}</span>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 hover:bg-primary-100 rounded-lg"
                    aria-label={tCommon('close')}
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
                <nav className="p-4 space-y-1">
                  {navItems.map((item) => (
                    <Link
                      key={item.key}
                      href={`/${locale}${item.href}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'block py-3 px-4 text-lg hover:bg-primary-100 rounded-lg transition-colors',
                        pathname.includes(item.href) && 'font-semibold bg-primary-50'
                      )}
                    >
                      {t(item.key)}
                    </Link>
                  ))}
                </nav>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
