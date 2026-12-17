'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { ShoppingBagIcon, HeartIcon, EyeIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { cn, formatPrice, getDiscountPercent } from '@/lib/utils';

interface ProductCardProps {
  product: {
    id: string;
    slug: string;
    price: number;
    comparePrice?: number | null;
    translations: { name: string; description?: string | null }[];
    images: { url: string; alt?: string | null }[];
    variants: { stock: number; color?: string | null; colorHex?: string | null }[];
  };
  locale: string;
  animationDelay?: number;
}

export default function ProductCard({ product, locale, animationDelay = 0 }: ProductCardProps) {
  const t = useTranslations('common');
  const [isHovered, setIsHovered] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const translation = product.translations[0];
  const name = translation?.name || 'Product';
  const mainImage = product.images[0]?.url;
  const hoverImage = product.images[1]?.url || mainImage;
  
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const isOutOfStock = totalStock === 0;
  const discount = product.comparePrice 
    ? getDiscountPercent(product.price, product.comparePrice) 
    : 0;

  const colors = Array.from(new Set(
    product.variants
      .filter(v => v.colorHex)
      .map(v => v.colorHex)
  )).slice(0, 4);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: animationDelay / 1000 }}
      className="group animate-fade-in"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Link href={`/${locale}/products/${product.slug}`} className="block">
        {/* Image Container */}
        <div className="relative aspect-[3/4] bg-primary-100 rounded-lg overflow-hidden mb-3">
          {/* Skeleton */}
          {!imageLoaded && (
            <div className="absolute inset-0 skeleton" />
          )}

          {/* Main Image */}
          {mainImage && (
            <Image
              src={mainImage}
              alt={name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={cn(
                'object-cover transition-all duration-500',
                isHovered && hoverImage !== mainImage ? 'opacity-0' : 'opacity-100',
                imageLoaded ? 'scale-100' : 'scale-105'
              )}
              onLoad={() => setImageLoaded(true)}
            />
          )}

          {/* Hover Image */}
          {hoverImage && hoverImage !== mainImage && (
            <Image
              src={hoverImage}
              alt={name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={cn(
                'object-cover transition-opacity duration-500',
                isHovered ? 'opacity-100' : 'opacity-0'
              )}
            />
          )}

          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {discount > 0 && (
              <span className="px-2 py-1 bg-black text-white text-xs font-medium rounded">
                -{discount}%
              </span>
            )}
            {isOutOfStock && (
              <span className="px-2 py-1 bg-primary-500 text-white text-xs font-medium rounded">
                {t('outOfStock')}
              </span>
            )}
          </div>

          {/* Wishlist Button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              setIsWishlisted(!isWishlisted);
            }}
            className={cn(
              'absolute top-2 right-2 p-2 rounded-full transition-all duration-300',
              isWishlisted 
                ? 'bg-black text-white' 
                : 'bg-white/80 backdrop-blur-sm hover:bg-white'
            )}
          >
            {isWishlisted ? (
              <HeartSolidIcon className="w-4 h-4" />
            ) : (
              <HeartIcon className="w-4 h-4" />
            )}
          </button>

          {/* Quick Actions */}
          <div
            className={cn(
              'absolute bottom-0 left-0 right-0 p-3 flex gap-2 transition-all duration-300',
              isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            )}
          >
            <button
              onClick={(e) => {
                e.preventDefault();
                // Quick add to cart logic
              }}
              disabled={isOutOfStock}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isOutOfStock
                  ? 'bg-primary-300 text-primary-500 cursor-not-allowed'
                  : 'bg-black text-white hover:bg-primary-800'
              )}
            >
              <ShoppingBagIcon className="w-4 h-4" />
              <span className="hidden sm:inline">{t('quickAdd')}</span>
            </button>
            <Link
              href={`/${locale}/products/${product.slug}`}
              className="p-2.5 bg-white rounded-lg hover:bg-primary-100 transition-colors"
            >
              <EyeIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Product Info */}
        <div className="space-y-1">
          <h3 className="font-medium text-sm md:text-base line-clamp-2 group-hover:underline">
            {name}
          </h3>
          
          {/* Colors */}
          {colors.length > 0 && (
            <div className="flex items-center gap-1">
              {colors.map((hex, i) => (
                <span
                  key={i}
                  className="w-3 h-3 rounded-full border border-primary-200"
                  style={{ backgroundColor: hex || undefined }}
                />
              ))}
              {product.variants.length > 4 && (
                <span className="text-xs text-primary-500">
                  +{product.variants.length - 4}
                </span>
              )}
            </div>
          )}

          {/* Price */}
          <div className="flex items-center gap-2">
            <span className="font-semibold">
              {formatPrice(product.price)}
            </span>
            {product.comparePrice && product.comparePrice > product.price && (
              <span className="text-sm text-primary-400 line-through">
                {formatPrice(product.comparePrice)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
