'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CategoryCardProps {
  category: {
    id: string;
    slug: string;
    image?: string | null;
    translations: { name: string; description?: string | null }[];
    _count?: { products: number };
  };
  locale: string;
  animationDelay?: number;
  variant?: 'default' | 'large';
}

export default function CategoryCard({ 
  category, 
  locale, 
  animationDelay = 0,
  variant = 'default' 
}: CategoryCardProps) {
  const translation = category.translations[0];
  const name = translation?.name || category.slug;
  const productCount = category._count?.products || 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: animationDelay / 1000 }}
      className="animate-fade-in"
    >
      <Link
        href={`/${locale}/category/${category.slug}`}
        className={cn(
          'group relative block overflow-hidden rounded-xl bg-primary-100',
          variant === 'large' ? 'aspect-[4/5]' : 'aspect-square'
        )}
      >
        {/* Background Image */}
        {category.image ? (
          <Image
            src={category.image}
            alt={name}
            fill
            sizes={variant === 'large' ? '50vw' : '(max-width: 640px) 50vw, 20vw'}
            className="object-cover transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary-200 to-primary-300" />
        )}

        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

        {/* Content */}
        <div className="absolute inset-0 flex flex-col justify-end p-4 md:p-6">
          <h3 className={cn(
            'font-display text-white mb-1 transition-transform duration-300 group-hover:translate-y-[-4px]',
            variant === 'large' ? 'text-2xl md:text-3xl' : 'text-lg md:text-xl'
          )}>
            {name}
          </h3>
          <p className="text-white/70 text-sm">
            {productCount} {productCount === 1 ? 'product' : 'products'}
          </p>
        </div>

        {/* Hover Border */}
        <div className="absolute inset-0 rounded-xl border-2 border-white/0 group-hover:border-white/30 transition-colors" />
      </Link>
    </motion.div>
  );
}
