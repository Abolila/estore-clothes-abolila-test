'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

/**
 * Badge configuration for different product states
 */
export interface BadgeConfig {
  /** Whether to show "New Arrival" badge (products < 7 days old) */
  isNew?: boolean;
  /** Whether this is a best seller (top products by orders) */
  isBestSeller?: boolean;
  /** Current stock level - shows "Limited Stock" when < 5 */
  stock?: number;
  /** Discount percentage - shows "Sale" badge when > 0 */
  discountPercent?: number;
  /** Custom badge text from admin */
  customBadge?: string;
  /** Custom badge color (Tailwind class) */
  customBadgeColor?: string;
}

interface ProductBadgesProps {
  badges: BadgeConfig;
  /** Display variant: 'stacked' for vertical list, 'inline' for horizontal */
  variant?: 'stacked' | 'inline';
  /** Size variant */
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * ProductBadges - Displays marketing badges on product cards/pages
 * 
 * @example
 * ```tsx
 * <ProductBadges 
 *   badges={{ isNew: true, discountPercent: 20, stock: 3 }}
 *   variant="stacked"
 * />
 * ```
 */
export default function ProductBadges({ 
  badges, 
  variant = 'stacked',
  size = 'sm',
  className 
}: ProductBadgesProps) {
  const t = useTranslations('common');
  const activeBadges: React.ReactNode[] = [];

  const badgeBase = cn(
    'font-medium rounded',
    size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
  );

  // Sale badge (highest priority - shows first)
  if (badges.discountPercent && badges.discountPercent > 0) {
    activeBadges.push(
      <span key="sale" className={cn(badgeBase, 'bg-black text-white')}>
        -{badges.discountPercent}%
      </span>
    );
  }

  // New Arrival badge
  if (badges.isNew) {
    activeBadges.push(
      <span key="new" className={cn(badgeBase, 'bg-black text-white')}>
        {t('new')}
      </span>
    );
  }

  // Best Seller badge
  if (badges.isBestSeller) {
    activeBadges.push(
      <span key="bestseller" className={cn(badgeBase, 'border border-black bg-white text-black')}>
        {t('bestSeller')}
      </span>
    );
  }

  // Limited Stock badge (when stock < 5)
  if (badges.stock !== undefined && badges.stock > 0 && badges.stock < 5) {
    activeBadges.push(
      <span key="limited" className={cn(badgeBase, 'bg-gray-700 text-white')}>
        {t('lowStock', { count: badges.stock })}
      </span>
    );
  }

  // Out of Stock badge
  if (badges.stock === 0) {
    activeBadges.push(
      <span key="outofstock" className={cn(badgeBase, 'bg-gray-500 text-white')}>
        {t('outOfStock')}
      </span>
    );
  }

  // Custom badge from admin
  if (badges.customBadge) {
    activeBadges.push(
      <span 
        key="custom" 
        className={cn(badgeBase, badges.customBadgeColor || 'bg-gray-900 text-white')}
      >
        {badges.customBadge}
      </span>
    );
  }

  if (activeBadges.length === 0) return null;

  return (
    <div 
      className={cn(
        'flex gap-1',
        variant === 'stacked' ? 'flex-col items-start' : 'flex-row flex-wrap',
        className
      )}
    >
      {activeBadges}
    </div>
  );
}
