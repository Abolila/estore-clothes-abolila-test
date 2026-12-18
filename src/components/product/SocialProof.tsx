'use client';

import { motion } from 'framer-motion';
import { FireIcon } from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface SocialProofProps {
  /** Current stock level (real value from the database). */
  stock: number;
  className?: string;
}

/**
 * Shows a low-stock hint based on the real stock count only.
 * Fake "people viewing now", "sold N this week" and "someone just bought"
 * indicators were removed: they were randomly generated and misleading.
 */
export default function SocialProof({ stock, className }: SocialProofProps) {
  const t = useTranslations('common');
  if (!(stock > 0 && stock <= 5)) return null;

  return (
    <div className={cn('space-y-2', className)}>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 text-sm font-medium text-black"
      >
        <FireIcon className="h-4 w-4" aria-hidden="true" />
        <span>{t('lowStock', { count: stock })}</span>
      </motion.div>
    </div>
  );
}
