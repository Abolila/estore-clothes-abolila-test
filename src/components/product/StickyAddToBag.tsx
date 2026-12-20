'use client';

import { ShoppingBagIcon } from '@heroicons/react/24/outline';
import { cn, formatPrice } from '@/lib/utils';

interface StickyAddToBagProps {
  price: number;
  quantity: number;
  label: string;
  disabled?: boolean;
  added?: boolean;
  onClick: () => void;
  locale: string;
}

export default function StickyAddToBag({
  price,
  quantity,
  label,
  disabled,
  added,
  onClick,
  locale,
}: StickyAddToBagProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-primary-200 bg-white p-3 md:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{formatPrice(price * quantity, locale)}</p>
        </div>
        <button
          type="button"
          onClick={onClick}
          className={cn(
            'flex flex-1 items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium',
            added ? 'bg-gray-700 text-white' : 'bg-black text-white',
            disabled && !added ? 'bg-primary-800' : ''
          )}
        >
          <ShoppingBagIcon className="h-5 w-5" />
          {label}
        </button>
      </div>
    </div>
  );
}
