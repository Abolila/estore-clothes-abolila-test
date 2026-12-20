'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { ShoppingBagIcon, HeartIcon, EyeIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { cn, formatPrice, getDiscountPercent } from '@/lib/utils';
import { isInWishlist, toggleWishlist } from '@/lib/wishlist';
import { addToCart } from '@/lib/cart';
import QuickViewModal from './QuickViewModal';

interface ProductCardProps {
  product: {
    id: string;
    slug: string;
    price: number;
    comparePrice?: number | null;
    translations: { locale?: string; name: string; description?: string | null }[];
    images: { url: string; alt?: string | null }[];
    variants: {
      id?: string;
      stock: number;
      color?: string | null;
      colorHex?: string | null;
      size?: string | null;
    }[];
  };
  locale: string;
  animationDelay?: number;
}

export default function ProductCard({ product, locale, animationDelay = 0 }: ProductCardProps) {
  const t = useTranslations('common');
  const tProduct = useTranslations('product');
  const [isHovered, setIsHovered] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  useEffect(() => {
    setIsWishlisted(isInWishlist(product.id));
    const sync = () => setIsWishlisted(isInWishlist(product.id));
    window.addEventListener('abolila-wishlist-updated', sync);
    return () => window.removeEventListener('abolila-wishlist-updated', sync);
  }, [product.id]);

  const translations = product.translations ?? [];
  const images = product.images ?? [];
  const variants = product.variants ?? [];
  const translation =
    translations.find((t) => 'locale' in t && (t as { locale?: string }).locale === locale) ||
    translations[0];
  const name = translation?.name || 'Product';
  const mainImage = images[0]?.url;
  const hoverImage = images[1]?.url || mainImage;

  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const isOutOfStock = totalStock === 0;
  const discount = product.comparePrice
    ? getDiscountPercent(product.price, product.comparePrice)
    : 0;

  const colors = Array.from(
    new Set(variants.filter((v) => v.colorHex).map((v) => v.colorHex))
  ).slice(0, 4);

  const defaultVariant =
    variants.find((v) => v.stock > 0) ?? variants[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isOutOfStock || !defaultVariant?.id) return;
    addToCart({
      variantId: defaultVariant.id,
      productId: product.id,
      productSlug: product.slug,
      name,
      price: product.price,
      image: mainImage ?? '',
      size: defaultVariant.size ?? undefined,
      color: defaultVariant.color ?? undefined,
      colorHex: defaultVariant.colorHex ?? undefined,
      maxStock: defaultVariant.stock,
    });
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: animationDelay / 1000 }}
        className="group animate-fade-in"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <Link href={`/${locale}/products/${product.slug}`} className="block">
          <div className="relative aspect-[3/4] bg-primary-100 rounded-lg overflow-hidden mb-phi-2">
            {!imageLoaded && <div className="absolute inset-0 skeleton" />}

            {mainImage && (
              <Image
                src={mainImage}
                alt={name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={cn(
                  'pointer-events-none object-cover transition-all duration-500',
                  isHovered && hoverImage !== mainImage ? 'opacity-0' : 'opacity-100',
                  imageLoaded ? 'scale-100' : 'scale-105'
                )}
                onLoad={() => setImageLoaded(true)}
              />
            )}

            {hoverImage && hoverImage !== mainImage && (
              <Image
                src={hoverImage}
                alt={name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={cn(
                  'pointer-events-none object-cover transition-opacity duration-500',
                  isHovered ? 'opacity-100' : 'opacity-0'
                )}
              />
            )}

            <div className="absolute top-2 start-2 flex flex-col gap-1">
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

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setIsWishlisted(toggleWishlist(product.id));
              }}
              className={cn(
                'absolute top-2 end-2 p-2 rounded-full transition-all duration-300',
                isWishlisted
                  ? 'bg-black text-white'
                  : 'bg-white/80 backdrop-blur-sm hover:bg-white'
              )}
              aria-label={tProduct('wishlist')}
            >
              {isWishlisted ? (
                <HeartSolidIcon className="w-4 h-4" />
              ) : (
                <HeartIcon className="w-4 h-4" />
              )}
            </button>

            <div
              className={cn(
                'absolute bottom-0 left-0 right-0 flex gap-2 p-3 transition-all duration-300 md:opacity-0 md:translate-y-4',
                isHovered ? 'md:opacity-100 md:translate-y-0' : '',
                'opacity-100'
              )}
            >
              <button
                type="button"
                onClick={handleQuickAdd}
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
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setQuickViewOpen(true);
                }}
                className="p-2.5 bg-white rounded-lg hover:bg-primary-100 transition-colors"
                aria-label={t('viewProduct')}
              >
                <EyeIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="font-medium text-sm md:text-base line-clamp-2 group-hover:underline">
              {name}
            </h3>

            {colors.length > 0 && (
              <div className="flex items-center gap-1">
                {colors.map((hex, i) => (
                  <span
                    key={i}
                    className="w-3 h-3 rounded-full border border-primary-200"
                    style={{ backgroundColor: hex || undefined }}
                  />
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="font-semibold">{formatPrice(product.price, locale)}</span>
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-sm text-primary-400 line-through">
                  {formatPrice(product.comparePrice, locale)}
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-600">
              {isOutOfStock ? t('outOfStock') : t('inStock')}
            </p>
          </div>
        </Link>
      </motion.div>

      <QuickViewModal
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
        product={product}
        locale={locale}
      />
    </>
  );
}