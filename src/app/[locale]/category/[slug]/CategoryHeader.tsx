'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';

interface CategoryHeaderProps {
  name: string;
  description?: string | null;
  productCount: number;
  subcategories?: { slug: string; name: string; count: number }[];
  locale: string;
}

/**
 * CategoryHeader - Hero section for category pages
 * 
 * Features:
 * - Category name and description
 * - Product count
 * - Subcategory navigation
 * - Animated entrance
 */
export default function CategoryHeader({
  name,
  description,
  productCount,
  subcategories,
  locale,
}: CategoryHeaderProps) {
  const t = useTranslations('category');

  return (
    <section className="bg-primary-900 text-white py-12 md:py-16">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl"
        >
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl mb-4">
            {name}
          </h1>
          {description && (
            <p className="text-lg text-primary-300 mb-4">{description}</p>
          )}
          <p className="text-primary-400">
            {t('productsCount', { count: productCount })}
          </p>
        </motion.div>

        {/* Subcategories */}
        {subcategories && subcategories.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-8"
          >
            <p className="text-sm text-primary-400 mb-3">{t('subcategories')}</p>
            <div className="flex flex-wrap gap-2">
              {subcategories.map((sub) => (
                <Link
                  key={sub.slug}
                  href={`/${locale}/category/${sub.slug}`}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-sm transition-colors"
                >
                  {sub.name} ({sub.count})
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
