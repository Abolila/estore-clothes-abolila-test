'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { HeartIcon, ShoppingBagIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import ImageGallery from '@/components/product/ImageGallery';
import SizeSelector from '@/components/product/SizeSelector';
import ColorSelector from '@/components/product/ColorSelector';
import QuantitySelector from '@/components/product/QuantitySelector';
import ProductBadges from '@/components/product/ProductBadges';
import SocialProof from '@/components/product/SocialProof';
import ShareProduct from '@/components/product/ShareProduct';
import ProductRecommendations, { saveToRecentlyViewed } from '@/components/ai/ProductRecommendations';
import SizeAdvisor from '@/components/ai/SizeAdvisor';
import ProductCard from '@/components/product/ProductCard';
import ProductAttributes from '@/components/product/ProductAttributes';
import { formatPrice, cn } from '@/lib/utils';
import { addToCart } from '@/lib/cart';
import { isInWishlist, toggleWishlist } from '@/lib/wishlist';
import { RecentlyViewed } from '@/components/ai/ProductRecommendations';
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
  specifications: SpecRow[];
  locale: string;
}

export default function ProductDetailClient({
  product,
  relatedProducts,
  specifications,
  locale,
}: ProductDetailClientProps) {
  const t = useTranslations('product');
  const tCommon = useTranslations('common');

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showSizeAdvisor, setShowSizeAdvisor] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  // Deterministic "sold this week" — Math.random() in render caused hydration #418.
  const soldCount =
    10 +
    (Array.from(product.id).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 41);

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
  const colors = product.variants
    .filter(v => v.color && v.colorHex)
    .reduce((acc, v) => {
      if (!acc.find(c => c.color === v.color)) {
        acc.push({ color: v.color!, colorHex: v.colorHex!, stock: v.stock });
      }
      return acc;
    }, [] as { color: string; colorHex: string; stock: number }[]);

  const stockBySize = product.variants.reduce((acc, v) => {
    if (v.size) {
      acc[v.size] = (acc[v.size] || 0) + v.stock;
    }
    return acc;
  }, {} as Record<string, number>);

  const selectedVariant = product.variants.find(
    v => v.size === selectedSize && v.color === selectedColor
  );

  const availableStock = selectedVariant?.stock ?? product.totalStock;
  const isOutOfStock = availableStock === 0;
  const isNew = new Date(product.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const handleAddToCart = () => {
    if (sizes.length && !selectedSize) return;
    if (colors.length && !selectedColor) return;

    if (!selectedVariant) return;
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
    setTimeout(() => setAddedToCart(false), 2000);
  };

  return (
    <div className="animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ImageGallery
            images={product.images}
            productName={product.name}
            zoomInLabel={t('zoomIn')}
            zoomOutLabel={t('zoomOut')}
            clickToZoomLabel={t('clickToZoom')}
          />
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          {/* Badges */}
          <ProductBadges
            badges={{
              isNew,
              discountPercent: product.discount,
              stock: availableStock,
            }}
            variant="inline"
            size="md"
          />

          {/* Title & Price */}
          <div>
            <h1 className="font-display text-3xl md:text-4xl mb-4">{product.name}</h1>
            <div className="flex items-center gap-4">
              <span className="text-2xl md:text-3xl font-semibold">
                {formatPrice(product.price)}
              </span>
              {product.comparePrice && product.comparePrice > product.price && (
                <>
                  <span className="text-xl text-primary-400 line-through">
                    {formatPrice(product.comparePrice)}
                  </span>
                  <span className="px-2 py-1 bg-red-100 text-red-600 text-sm font-medium rounded">
                    Save {formatPrice(product.comparePrice - product.price)}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Social Proof */}
          <SocialProof
            productId={product.id}
            stock={availableStock}
            soldCount={soldCount}
            showViewers
            showSoldCount
          />

          {/* Description */}
          {product.description && (
            <div className="prose prose-sm max-w-none text-primary-600">
              <p>{product.description}</p>
            </div>
          )}

          <hr className="border-primary-100" />

          {/* Size Selector */}
          {sizes.length > 0 && (
            <div>
              <SizeSelector
                sizes={sizes}
                selectedSize={selectedSize}
                onSelect={setSelectedSize}
                stockBySize={stockBySize}
                categorySlug={product.categorySlug}
              />
              <button
                onClick={() => setShowSizeAdvisor(true)}
                className="mt-2 flex items-center gap-2 text-sm text-primary-500 hover:text-black"
              >
                <SparklesIcon className="w-4 h-4" />
                Get AI size recommendation
              </button>
            </div>
          )}

          {/* Color Selector */}
          {colors.length > 0 && (
            <ColorSelector
              colors={colors}
              selectedColor={selectedColor}
              onSelect={setSelectedColor}
            />
          )}

          {/* Quantity */}
          <QuantitySelector
            quantity={quantity}
            onChange={setQuantity}
            max={Math.min(availableStock, 10)}
          />

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <motion.button
              onClick={handleAddToCart}
              disabled={isOutOfStock || (sizes.length > 0 && !selectedSize)}
              whileTap={{ scale: 0.98 }}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 py-4 rounded-lg text-lg font-medium transition-all',
                isOutOfStock
                  ? 'bg-primary-200 text-primary-500 cursor-not-allowed'
                  : addedToCart
                  ? 'bg-green-500 text-white'
                  : 'bg-black text-white hover:bg-primary-800'
              )}
            >
              {addedToCart ? (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Added to Cart!
                </>
              ) : isOutOfStock ? (
                tCommon('outOfStock')
              ) : (
                <>
                  <ShoppingBagIcon className="w-5 h-5" />
                  {tCommon('addToCart')} - {formatPrice(product.price * quantity)}
                </>
              )}
            </motion.button>

            <button
              onClick={() => setIsWishlisted(toggleWishlist(product.id))}
              className={cn(
                'p-4 rounded-lg border transition-all',
                isWishlisted
                  ? 'border-red-500 text-red-500 bg-red-50'
                  : 'border-primary-300 hover:border-black'
              )}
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

          {/* Size/selection warning */}
          {sizes.length > 0 && !selectedSize && (
            <p className="text-sm text-orange-600">
              Please select a size to add to cart
            </p>
          )}

          {/* Stock Status */}
          <div className="flex items-center gap-2 text-sm">
            {isOutOfStock ? (
              <span className="text-red-500">● Out of Stock</span>
            ) : availableStock < 5 ? (
              <span className="text-orange-500">● Only {availableStock} left</span>
            ) : (
              <span className="text-green-500">● In Stock</span>
            )}
          </div>

          <ProductAttributes attributes={specifications} title={t('specifications')} />

          {/* Features */}
          <div className="grid grid-cols-2 gap-4 py-4 border-t border-primary-100">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                🚚
              </div>
              <div>
                <p className="font-medium">Free Shipping</p>
                <p className="text-primary-500">On orders over $50</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                ↩️
              </div>
              <div>
                <p className="font-medium">Easy Returns</p>
                <Link href={`/${locale}/returns`} className="text-primary-500 hover:text-black underline underline-offset-2">
                  COD returns policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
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

      {/* Size Advisor Modal */}
      <SizeAdvisor
        open={showSizeAdvisor}
        onClose={() => setShowSizeAdvisor(false)}
        productCategory={product.categorySlug as 'men' | 'women' | 'kids'}
        availableSizes={sizes}
        onSizeSelect={setSelectedSize}
      />

      <RecentlyViewed locale={locale} excludeProductId={product.id} />
    </div>
  );
}
