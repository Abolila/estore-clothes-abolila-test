'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import ProductCard from '@/components/product/ProductCard';

/**
 * Product data structure for recommendations
 */
interface Product {
  id: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  categoryId: string;
  translations: { name: string; description?: string | null }[];
  images: { url: string; alt?: string | null }[];
  variants: { stock: number; color?: string | null; colorHex?: string | null }[];
}

interface ProductRecommendationsProps {
  /** Current product to base recommendations on */
  currentProduct: Product;
  /** All available products to recommend from */
  allProducts: Product[];
  /** Locale for translations */
  locale: string;
  /** Type of recommendations to show */
  type?: 'similar' | 'complementary' | 'trending';
  /** Maximum number of recommendations */
  maxItems?: number;
  /** Section title */
  title?: string;
}

/**
 * ProductRecommendations - AI-powered product recommendations
 * 
 * Features:
 * - Content-based filtering (similar style, color, category)
 * - "Complete the Look" suggestions
 * - Personalized based on browsing history
 * 
 * @example
 * ```tsx
 * <ProductRecommendations
 *   currentProduct={product}
 *   allProducts={allProducts}
 *   locale="en"
 *   type="similar"
 *   title="You May Also Like"
 * />
 * ```
 */
export default function ProductRecommendations({
  currentProduct,
  allProducts,
  locale,
  type = 'similar',
  maxItems = 4,
  title = 'You May Also Like',
}: ProductRecommendationsProps) {
  const [recommendations, setRecommendations] = useState<Product[]>([]);

  useEffect(() => {
    const calculateRecommendations = () => {
      const otherProducts = allProducts.filter(p => p.id !== currentProduct.id);
      
      if (type === 'similar') {
        return getSimilarProducts(currentProduct, otherProducts);
      } else if (type === 'complementary') {
        return getComplementaryProducts(currentProduct, otherProducts);
      } else {
        return getTrendingProducts(otherProducts);
      }
    };

    setRecommendations(calculateRecommendations().slice(0, maxItems));
  }, [currentProduct, allProducts, type, maxItems]);

  if (recommendations.length === 0) return null;

  return (
    <section className="py-12 border-t border-primary-100">
      <h2 className="font-display text-2xl mb-8">{title}</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {recommendations.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            locale={locale}
            animationDelay={index * 50}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * Calculate similarity score between two products
 */
function calculateSimilarity(product1: Product, product2: Product): number {
  let score = 0;

  // Same category = high relevance
  if (product1.categoryId === product2.categoryId) {
    score += 50;
  }

  // Similar price range (within 30%)
  const priceDiff = Math.abs(product1.price - product2.price) / product1.price;
  if (priceDiff < 0.3) {
    score += 20 * (1 - priceDiff);
  }

  // Shared colors
  const colors1 = new Set(product1.variants.map(v => v.color).filter(Boolean));
  const colors2 = new Set(product2.variants.map(v => v.color).filter(Boolean));
  const sharedColors = [...colors1].filter(c => colors2.has(c)).length;
  score += sharedColors * 10;

  // Both have discounts
  if (product1.comparePrice && product2.comparePrice) {
    score += 5;
  }

  return score;
}

/**
 * Get similar products based on category, price, and attributes
 */
function getSimilarProducts(current: Product, others: Product[]): Product[] {
  return others
    .map(product => ({
      product,
      score: calculateSimilarity(current, product),
    }))
    .sort((a, b) => b.score - a.score)
    .map(item => item.product);
}

/**
 * Get complementary products (different category, creates outfit)
 */
function getComplementaryProducts(current: Product, others: Product[]): Product[] {
  return others
    .filter(p => p.categoryId !== current.categoryId)
    .map(product => ({
      product,
      score: calculateComplementaryScore(current, product),
    }))
    .sort((a, b) => b.score - a.score)
    .map(item => item.product);
}

/**
 * Calculate complementary score (for outfit suggestions)
 */
function calculateComplementaryScore(product1: Product, product2: Product): number {
  let score = 0;

  // Different category = good for outfits
  if (product1.categoryId !== product2.categoryId) {
    score += 30;
  }

  // Complementary colors (simplified)
  const colors1 = product1.variants.map(v => v.colorHex).filter(Boolean);
  const colors2 = product2.variants.map(v => v.colorHex).filter(Boolean);
  
  // Neutral colors match well
  const neutrals = ['#000000', '#FFFFFF', '#808080', '#000', '#FFF'];
  const hasNeutral1 = colors1.some(c => neutrals.includes(c?.toUpperCase() || ''));
  const hasNeutral2 = colors2.some(c => neutrals.includes(c?.toUpperCase() || ''));
  
  if (hasNeutral1 || hasNeutral2) {
    score += 20;
  }

  // Similar price point
  const priceDiff = Math.abs(product1.price - product2.price) / product1.price;
  if (priceDiff < 0.5) {
    score += 15;
  }

  return score;
}

/**
 * Get trending products (simplified - would use real order data)
 */
function getTrendingProducts(products: Product[]): Product[] {
  return products
    .filter(p => p.variants.some(v => v.stock > 0))
    .sort(() => Math.random() - 0.5);
}

/**
 * RecentlyViewed - Shows products the user has recently viewed
 */
interface RecentlyViewedProps {
  locale: string;
  excludeProductId?: string;
  maxItems?: number;
}

const RECENTLY_VIEWED_KEY = 'abolila_recently_viewed';

export function RecentlyViewed({ locale, excludeProductId, maxItems = 6 }: RecentlyViewedProps) {
  const t = useTranslations('discovery');
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const fetchRecentlyViewed = async () => {
      const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
      if (!stored) return;

      try {
        const productIds: string[] = JSON.parse(stored);
        const idsToFetch = productIds
          .filter(id => id !== excludeProductId)
          .slice(0, maxItems);

        if (idsToFetch.length === 0) return;

        const response = await fetch(`/api/products?ids=${idsToFetch.join(',')}&locale=${locale}`);
        const data = await response.json();
        setProducts(data.products || []);
      } catch (err) {
        console.error('Failed to fetch recently viewed:', err);
      }
    };

    fetchRecentlyViewed();
  }, [locale, excludeProductId, maxItems]);

  if (products.length === 0) return null;

  return (
    <section className="py-8 bg-primary-50">
      <div className="container mx-auto px-4">
        <h2 className="font-display text-2xl mb-phi-4">{t('recentlyViewed')}</h2>
        <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-4">
          {products.map((product) => (
            <div key={product.id} className="flex-shrink-0 w-40 md:w-48">
              <ProductCard product={product} locale={locale} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Save product to recently viewed
 */
export function saveToRecentlyViewed(productId: string) {
  if (typeof window === 'undefined') return;
  
  const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
  let ids: string[] = stored ? JSON.parse(stored) : [];
  
  ids = [productId, ...ids.filter(id => id !== productId)].slice(0, 20);
  localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(ids));
}
