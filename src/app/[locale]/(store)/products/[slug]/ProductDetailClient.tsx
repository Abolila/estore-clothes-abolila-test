'use client';

import { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { HeartIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import ImageGallery from '@/components/product/ImageGallery';
import PhotoTurntable from '@/components/viewer/PhotoTurntable';
import SizeSelector from '@/components/product/SizeSelector';
import ColorSelector from '@/components/product/ColorSelector';
import QuantitySelector from '@/components/product/QuantitySelector';
import ProductBadges from '@/components/product/ProductBadges';
import SocialProof from '@/components/product/SocialProof';
import ShareProduct from '@/components/product/ShareProduct';
import { saveToRecentlyViewed } from '@/components/ai/ProductRecommendations';
import SizeAdvisor from '@/components/ai/SizeAdvisor';
import ProductCard from '@/components/product/ProductCard';
import ProductAttributes from '@/components/product/ProductAttributes';
import NotifyMeForm from '@/components/product/NotifyMeForm';
import StickyAddToBag from '@/components/product/StickyAddToBag';
import CompleteTheLook from '@/components/product/CompleteTheLook';
import { formatPrice, cn } from '@/lib/utils';
import { addToCart } from '@/lib/cart';
import { isInWishlist, toggleWishlist } from '@/lib/wishlist';
import { RecentlyViewed } from '@/components/ai/ProductRecommendations';
import { findVariant, stockForColor, stockForSize } from '@/lib/variant-stock';
import type { CompleteLookItem } from '@/lib/complete-look';
import Link from 'next/link';

interface ProductVariant {
  id: string;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  stock: number;
}

interface ProductData {
  id: string;
  slug: string;
  price: number;
  comparePrice: number | null;
  name: string;
  description: string;
  images: { url: string; alt: string | null }[];
  variants: ProductVariant[];
  categorySlug: string;
  gender: string | null;
  outfitSlot: string | null;
  discount: number;
  totalStock: number;
  createdAt: string;
}

interface RelatedProduct {
  id: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  translations: { name: string }[];
  images: { url: string; alt?: string | null }[];
  variants: { stock: number; color?: string | null; colorHex?: string | null }[];
}

interface SpecRow {
  key: string;
  label: string;
  value: string;
}

interface ProductDetailClientProps {
  product: ProductData;
  relatedProducts: RelatedProduct[];
  completeLook: CompleteLookItem[];
  specifications: SpecRow[];
  locale: string;
  freeShippingThreshold: number;
}

export default function ProductDetailClient({
  product,
  relatedProducts,
  completeLook,
  specifications,
  locale,
  freeShippingThreshold,
}: ProductDetailClientProps) {
  const t = useTranslations('product');
  const tCommon = useTranslations('common');
  const tViewer = useTranslations('viewer');

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showSizeAdvisor, setShowSizeAdvisor] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [sizePrompt, setSizePrompt] = useState(false);

  useEffect(() => {
    saveToRecentlyViewed(product.id);
    setIsWishlisted(isInWishlist(product.id));
  }, [product.id]);

  useEffect(() => {
    const sync = () => setIsWishlisted(isInWishlist(product.id));
    window.addEventListener('abolila-wishlist-updated', sync);
    return () => window.removeEventListener('abolila-wishlist-updated', sync);
  }, [product.id]);

  const sizes = Array.from(new Set(product.variants.map(v => v.size).filter(Boolean))) as string[];
  const colorNames = product.variants
    .filter(v => v.color && v.colorHex)
    .reduce((acc, v) => {
      if (!acc.find(c => c.color === v.color)) {
        acc.push({ color: v.color!, colorHex: v.colorHex! });
      }
      return acc;
    }, [] as { color: string; colorHex: string }[]);

  const stockBySize = useMemo(() => {
    const acc: Record<string, number> = {};
    for (const size of sizes) {
      acc[size] = stockForSize(product.variants, size, selectedColor);
    }
    return acc;
  }, [product.variants, sizes, selectedColor]);

  const colors = colorNames.map((c) => ({
    ...c,
    stock: stockForColor(product.variants, c.color, selectedSize),
  }));

  const selectedVariant = findVariant(product.variants, selectedSize, selectedColor)
    ?? (sizes.length === 0 && colorNames.length === 0 ? product.variants[0] : undefined)
    ?? (sizes.length === 0 && selectedColor
      ? product.variants.find((v) => v.color === selectedColor)
      : undefined)
    ?? (colorNames.length === 0 && selectedSize
      ? product.variants.find((v) => v.size === selectedSize)
      : undefined);

  const needsSize = sizes.length > 0;
  const needsColor = colorNames.length > 0;
  const selectionComplete =
    (!needsSize || !!selectedSize) && (!needsColor || !!selectedColor);

  const availableStock = selectedVariant?.stock ?? (selectionComplete ? 0 : product.totalStock);
  const pairSoldOut = selectionComplete && (!selectedVariant || selectedVariant.stock === 0);
  const isOutOfStock = product.totalStock === 0 || pairSoldOut;
  const isNew = new Date(product.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const scrollToOptions = () => {
    const target = needsSize && !selectedSize
      ? document.getElementById('product-size-selector')
      : document.getElementById('product-color-selector');
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setSizePrompt(true);
  };

  const handleAddToCart = () => {
    if (needsSize && !selectedSize) {
      scrollToOptions();
      return;
    }
    if (needsColor && !selectedColor) {
      scrollToOptions();
      return;
    }
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    addToCart({
      variantId: selectedVariant.id,
      productId: product.id,
      productSlug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images[0]?.url ?? '',
      size: selectedSize ?? undefined,
      color: selectedColor ?? undefined,
      colorHex: selectedVariant.colorHex ?? undefined,
      maxStock: selectedVariant.stock,
      quantity,
    });
    setAddedToCart(true);
    setSizePrompt(false);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const addLabel = addedToCart
    ? t('addedToCart')
    : pairSoldOut
      ? t('notifyMe')
      : !selectionComplete
        ? (needsSize && !selectedSize ? t('selectSize') : t('selectColor'))
                : `${tCommon('addToCart')} - ${formatPrice(product.price * quantity, locale)}`;

  const advisorCategory =
    product.categorySlug === 'women' || product.gender === 'women'
      ? 'women'
      : product.categorySlug === 'kids' || product.gender === 'kids'
        ? 'kids'
        : 'men';

  return (
    <div className="animate-fade-in pb-24 md:pb-0">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ImageGallery
            images={product.images}
            productName={product.name}
            zoomInLabel={t('zoomIn')}
            zoomOutLabel={t('zoomOut')}
            clickToZoomLabel={t('clickToZoom')}
          />
          {product.images.length > 1 && (
            <div className="mt-[21px]">
              <h2 className="mb-[8px] font-medium">{tViewer('productAngles')}</h2>
              <PhotoTurntable images={product.images} productName={product.name} />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <ProductBadges
            badges={{
              isNew,
              discountPercent: product.discount,
              stock: availableStock,
            }}
            variant="inline"
            size="md"
          />

          <div>
            <h1 className="font-display text-3xl md:text-4xl mb-4">{product.name}</h1>
            <div className="flex items-center gap-4">
              <span className="text-2xl md:text-3xl font-semibold">
                {formatPrice(product.price, locale)}
              </span>
              {product.comparePrice && product.comparePrice > product.price && (
                <>
                  <span className="text-xl text-primary-400 line-through">
                    {formatPrice(product.comparePrice, locale)}
                  </span>
                  <span className="px-2 py-1 bg-black text-white text-sm font-medium rounded">
                    {t('saveAmount', { amount: formatPrice(product.comparePrice - product.price, locale) })}
                  </span>
                </>
              )}
            </div>
          </div>

          <SocialProof stock={availableStock} />

          <hr className="border-primary-100" />

          {colors.length > 0 && (
            <ColorSelector
              colors={colors}
              selectedColor={selectedColor}
              onSelect={(color) => {
                setSelectedColor(color);
                setSizePrompt(false);
              }}
            />
          )}

          {sizes.length > 0 && (
            <div>
              <SizeSelector
                sizes={sizes}
                selectedSize={selectedSize}
                onSelect={(size) => {
                  setSelectedSize(size);
                  setSizePrompt(false);
                }}
                stockBySize={stockBySize}
                categorySlug={product.categorySlug}
                gender={product.gender}
                outfitSlot={product.outfitSlot}
              />
              <button
                type="button"
                onClick={() => setShowSizeAdvisor(true)}
                className="mt-2 flex items-center gap-2 text-sm text-primary-500 hover:text-black"
              >
                {t('sizeAdvisor')}
              </button>
            </div>
          )}

          {!pairSoldOut && (
            <QuantitySelector
              quantity={quantity}
              onChange={setQuantity}
              max={Math.min(Math.max(availableStock, 1), 10)}
            />
          )}

          <div className="hidden md:flex flex-col sm:flex-row gap-3">
            <motion.button
              type="button"
              onClick={pairSoldOut ? scrollToOptions : handleAddToCart}
              disabled={product.totalStock === 0}
              whileTap={{ scale: 0.98 }}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 py-4 rounded-lg text-lg font-medium transition-all',
                product.totalStock === 0
                  ? 'bg-primary-200 text-primary-500 cursor-not-allowed'
                  : addedToCart
                  ? 'bg-gray-700 text-white'
                  : 'bg-black text-white hover:bg-primary-800'
              )}
            >
              {addedToCart ? (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {t('addedToCart')}
                </>
              ) : product.totalStock === 0 ? (
                tCommon('outOfStock')
              ) : (
                <>
                  <ShoppingBagIcon className="w-5 h-5" />
                  {addLabel}
                </>
              )}
            </motion.button>

            <button
              type="button"
              onClick={() => setIsWishlisted(toggleWishlist(product.id))}
              className={cn(
                'p-4 rounded-lg border transition-all',
                isWishlisted
                  ? 'border-black text-black bg-gray-100'
                  : 'border-primary-300 hover:border-black'
              )}
              aria-label={t('wishlist')}
            >
              {isWishlisted ? (
                <HeartSolidIcon className="w-6 h-6" />
              ) : (
                <HeartIcon className="w-6 h-6" />
              )}
            </button>

            <ShareProduct
              url={`/${locale}/products/${product.slug}`}
              title={product.name}
            />
          </div>

          {sizePrompt && !selectionComplete && (
            <p className="text-sm text-gray-700" role="status">
              {needsSize && !selectedSize ? t('selectSizePrompt') : t('selectColorPrompt')}
            </p>
          )}

          {pairSoldOut && selectedSize && (
            <NotifyMeForm
              productId={product.id}
              size={selectedSize}
              color={selectedColor}
              locale={locale}
            />
          )}

          <div className="flex items-center gap-2 text-sm">
            {product.totalStock === 0 || pairSoldOut ? (
              <span className="text-gray-700">● {t('outOfStock')}</span>
            ) : availableStock < 5 ? (
              <span className="text-gray-700">● {t('onlyLeft', { count: availableStock })}</span>
            ) : (
              <span className="text-gray-700">● {t('inStock')}</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 py-4 border-t border-primary-100">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                🚚
              </div>
              <div>
                <p className="font-medium">{t('freeShipping')}</p>
                <p className="text-primary-500">{t('freeShippingOver', { amount: formatPrice(freeShippingThreshold, locale) })}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                ↩️
              </div>
              <div>
                <p className="font-medium">{t('easyReturns')}</p>
                <Link href={`/${locale}/returns`} className="text-primary-500 hover:text-black underline underline-offset-2">
                  {t('codReturns')}
                </Link>
              </div>
            </div>
          </div>

          {product.description && (
            <div className="prose prose-sm max-w-none text-primary-600">
              <p>{product.description}</p>
            </div>
          )}

          <ProductAttributes attributes={specifications} title={t('specifications')} />
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-8 border-t border-primary-100">
          <h2 className="font-display text-2xl mb-8">{t('relatedProducts')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {relatedProducts.map((related, index) => (
              <ProductCard
                key={related.id}
                product={related}
                locale={locale}
                animationDelay={index * 50}
              />
            ))}
          </div>
        </section>
      )}

      <CompleteTheLook items={completeLook} locale={locale} />

      {sizes.length > 0 && (
        <SizeAdvisor
          open={showSizeAdvisor}
          onClose={() => setShowSizeAdvisor(false)}
          productCategory={advisorCategory}
          availableSizes={sizes}
          onSizeSelect={setSelectedSize}
          categorySlug={product.categorySlug}
          outfitSlot={product.outfitSlot}
        />
      )}

      <RecentlyViewed locale={locale} excludeProductId={product.id} />

      <StickyAddToBag
        price={product.price}
        quantity={quantity}
        label={addLabel}
        added={addedToCart}
        onClick={pairSoldOut ? scrollToOptions : handleAddToCart}
        locale={locale}
      />
    </div>
  );
}
