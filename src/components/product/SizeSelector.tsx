'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import SizeChartModal from './SizeChartModal';

interface SizeSelectorProps {
  sizes: string[];
  selectedSize: string | null;
  onSelect: (size: string) => void;
  stockBySize: Record<string, number>;
  categorySlug?: string;
  gender?: string | null;
  outfitSlot?: string | null;
}

export default function SizeSelector({
  sizes,
  selectedSize,
  onSelect,
  stockBySize,
  categorySlug,
  gender,
  outfitSlot,
}: SizeSelectorProps) {
  const t = useTranslations('product');
  const [sizeChartOpen, setSizeChartOpen] = useState(false);

  const uniqueSizes = Array.from(new Set(sizes));

  return (
    <div className="space-y-3" id="product-size-selector">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">
          {t('size')}: {selectedSize && <span className="text-primary-500">{selectedSize}</span>}
        </label>
        <button
          type="button"
          onClick={() => setSizeChartOpen(true)}
          className="text-sm text-primary-500 hover:text-black underline underline-offset-4"
        >
          {t('sizeChart')}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {uniqueSizes.map((size) => {
          const stock = stockBySize[size] || 0;
          const isOutOfStock = stock === 0;

          return (
            <button
              key={size}
              type="button"
              onClick={() => onSelect(size)}
              aria-pressed={selectedSize === size}
              aria-label={isOutOfStock ? `${size} — ${t('soldOutSize')}` : size}
              className={cn(
                'min-w-[48px] h-12 px-4 border rounded-lg text-sm font-medium transition-all',
                selectedSize === size
                  ? 'border-black bg-black text-white'
                  : isOutOfStock
                  ? 'border-primary-200 text-primary-400 line-through'
                  : 'border-primary-300 hover:border-black'
              )}
            >
              {size}
            </button>
          );
        })}
      </div>

      <SizeChartModal
        open={sizeChartOpen}
        onClose={() => setSizeChartOpen(false)}
        categorySlug={categorySlug}
        gender={gender}
        outfitSlot={outfitSlot}
        productSizes={uniqueSizes}
      />
    </div>
  );
}
