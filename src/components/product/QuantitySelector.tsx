'use client';

import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface QuantitySelectorProps {
  quantity: number;
  onChange: (quantity: number) => void;
  max?: number;
  min?: number;
}

export default function QuantitySelector({
  quantity,
  onChange,
  max = 10,
  min = 1,
}: QuantitySelectorProps) {
  const t = useTranslations('product');

  const decrease = () => {
    if (quantity > min) onChange(quantity - 1);
  };

  const increase = () => {
    if (quantity < max) onChange(quantity + 1);
  };

  return (
    <div className="space-y-3">
      <label className="text-sm font-medium">{t('quantity')}</label>
      <div className="flex items-center gap-1">
        <button
          onClick={decrease}
          disabled={quantity <= min}
          className={cn(
            'w-10 h-10 flex items-center justify-center border border-primary-300 rounded-lg transition-colors',
            quantity <= min
              ? 'opacity-50 cursor-not-allowed'
              : 'hover:border-black hover:bg-primary-50'
          )}
        >
          <MinusIcon className="w-4 h-4" />
        </button>
        <input
          type="number"
          value={quantity}
          onChange={(e) => {
            const val = parseInt(e.target.value);
            if (!isNaN(val) && val >= min && val <= max) {
              onChange(val);
            }
          }}
          min={min}
          max={max}
          className="w-16 h-10 text-center border border-primary-300 rounded-lg focus:outline-none focus:border-black"
        />
        <button
          onClick={increase}
          disabled={quantity >= max}
          className={cn(
            'w-10 h-10 flex items-center justify-center border border-primary-300 rounded-lg transition-colors',
            quantity >= max
              ? 'opacity-50 cursor-not-allowed'
              : 'hover:border-black hover:bg-primary-50'
          )}
        >
          <PlusIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
