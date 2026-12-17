'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EyeIcon, FireIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

/**
 * Props for the SocialProof component
 */
interface SocialProofProps {
  /** Product ID for tracking */
  productId: string;
  /** Current stock level */
  stock: number;
  /** Number of times sold (for display) */
  soldCount?: number;
  /** Show viewing count indicator */
  showViewers?: boolean;
  /** Show sold this week counter */
  showSoldCount?: boolean;
  className?: string;
}

/**
 * SocialProof - Displays urgency and social proof indicators
 * 
 * Features:
 * - "X people viewing this" with live simulation
 * - "Only X left in stock" warning
 * - "Sold X times this week" counter
 * 
 * @example
 * ```tsx
 * <SocialProof 
 *   productId="123"
 *   stock={3}
 *   soldCount={42}
 *   showViewers
 *   showSoldCount
 * />
 * ```
 */
export default function SocialProof({
  productId,
  stock,
  soldCount = 0,
  showViewers = true,
  showSoldCount = true,
  className,
}: SocialProofProps) {
  const [viewerCount, setViewerCount] = useState(0);

  useEffect(() => {
    const baseViewers = Math.floor(Math.random() * 8) + 2;
    setViewerCount(baseViewers);

    const interval = setInterval(() => {
      setViewerCount(prev => {
        const change = Math.random() > 0.5 ? 1 : -1;
        const newCount = prev + change;
        return Math.max(1, Math.min(15, newCount));
      });
    }, 5000 + Math.random() * 5000);

    return () => clearInterval(interval);
  }, [productId]);

  const showLowStock = stock > 0 && stock <= 5;

  return (
    <div className={cn('space-y-2', className)}>
      {/* Viewers indicator */}
      {showViewers && viewerCount > 0 && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 text-sm text-primary-600"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <EyeIcon className="w-4 h-4" />
          <span>
            <strong className="text-black">{viewerCount}</strong> people viewing this right now
          </span>
        </motion.div>
      )}

      {/* Low stock warning */}
      {showLowStock && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-2 text-sm text-orange-600"
        >
          <FireIcon className="w-4 h-4" />
          <span>
            Hurry! Only <strong>{stock}</strong> left in stock
          </span>
        </motion.div>
      )}

      {/* Sold count */}
      {showSoldCount && soldCount > 0 && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-2 text-sm text-primary-600"
        >
          <ShoppingBagIcon className="w-4 h-4" />
          <span>
            Sold <strong className="text-black">{soldCount}</strong> times this week
          </span>
        </motion.div>
      )}
    </div>
  );
}

/**
 * RecentPurchasePopup - Shows a popup when someone "buys" a product
 * Simulates real-time purchases for social proof
 */
interface RecentPurchasePopupProps {
  /** Whether to show the popup */
  enabled?: boolean;
}

const samplePurchases = [
  { name: 'Ahmed', location: 'Dubai', product: 'Classic White T-Shirt' },
  { name: 'Sarah', location: 'Riyadh', product: 'Summer Dress' },
  { name: 'Mohammed', location: 'Cairo', product: 'Leather Belt' },
  { name: 'Fatima', location: 'Abu Dhabi', product: 'Kids Sneakers' },
  { name: 'Omar', location: 'Jeddah', product: 'Slim Fit Jeans' },
];

export function RecentPurchasePopup({ enabled = true }: RecentPurchasePopupProps) {
  const [purchase, setPurchase] = useState<typeof samplePurchases[0] | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const showPurchase = () => {
      const randomPurchase = samplePurchases[Math.floor(Math.random() * samplePurchases.length)];
      setPurchase(randomPurchase);
      setVisible(true);

      setTimeout(() => setVisible(false), 4000);
    };

    const initialDelay = setTimeout(showPurchase, 8000);
    const interval = setInterval(showPurchase, 20000 + Math.random() * 20000);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(interval);
    };
  }, [enabled]);

  return (
    <AnimatePresence>
      {visible && purchase && (
        <motion.div
          initial={{ opacity: 0, y: 50, x: 0 }}
          animate={{ opacity: 1, y: 0, x: 0 }}
          exit={{ opacity: 0, y: 50 }}
          className="fixed bottom-4 left-4 z-40 max-w-xs bg-white rounded-lg shadow-xl border border-primary-100 overflow-hidden"
        >
          <div className="p-4 flex items-center gap-3">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
              <ShoppingBagIcon className="w-6 h-6 text-primary-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {purchase.name} from {purchase.location}
              </p>
              <p className="text-xs text-primary-500 truncate">
                Just purchased {purchase.product}
              </p>
              <p className="text-xs text-primary-400">
                {Math.floor(Math.random() * 5) + 1} minutes ago
              </p>
            </div>
          </div>
          <button
            onClick={() => setVisible(false)}
            className="absolute top-1 right-1 p-1 text-primary-400 hover:text-black"
          >
            ×
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
