'use client';

import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CheckIcon } from '@heroicons/react/24/solid';
import { localizeCatalogTerm } from '@/config/store.config';
import { cn } from '@/lib/utils';

interface ColorOption {
  color: string;
  colorHex: string;
  stock: number;
}

interface ColorSelectorProps {
  colors: ColorOption[];
  selectedColor: string | null;
  onSelect: (color: string) => void;
}

export default function ColorSelector({
  colors,
  selectedColor,
  onSelect,
}: ColorSelectorProps) {
  const t = useTranslations('product');
  const locale = (useParams().locale as string) || 'en';

  const uniqueColors = colors.reduce((acc, curr) => {
    if (!acc.find(c => c.color === curr.color)) {
      acc.push(curr);
    }
    return acc;
  }, [] as ColorOption[]);

  if (uniqueColors.length === 0) return null;

  const selectedColorName = uniqueColors.find(c => c.color === selectedColor)?.color;
  const selectedColorLabel = selectedColorName ? localizeCatalogTerm(selectedColorName, locale) : '';

  return (
    <div className="space-y-3" id="product-color-selector">
      <label className="text-sm font-medium">
        {t('color')}: {selectedColorName && (
          <span className="text-primary-500">{selectedColorLabel}</span>
        )}
      </label>

      <div className="flex flex-wrap gap-2">
        {uniqueColors.map((option) => {
          const isSelected = selectedColor === option.color;
          const isOutOfStock = option.stock === 0;
          const isLight = isLightColor(option.colorHex);

          return (
            <button
              key={option.color}
              type="button"
              onClick={() => onSelect(option.color)}
              aria-pressed={isSelected}
              aria-label={option.color}
              title={`${localizeCatalogTerm(option.color, locale)}${isOutOfStock ? ` (${t('outOfStock')})` : ''}`}
              className={cn(
                'relative w-10 h-10 rounded-full border-2 transition-all',
                isSelected
                  ? 'border-black scale-110'
                  : isOutOfStock
                  ? 'border-primary-200 opacity-50'
                  : 'border-transparent hover:border-primary-400 hover:scale-105',
                'ring-2 ring-offset-2',
                isSelected ? 'ring-black' : 'ring-transparent'
              )}
              style={{ backgroundColor: option.colorHex }}
            >
              {isSelected && (
                <CheckIcon
                  className={cn(
                    'absolute inset-0 m-auto w-5 h-5',
                    isLight ? 'text-black' : 'text-white'
                  )}
                />
              )}
              {isOutOfStock && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-full h-0.5 bg-primary-400 rotate-45 transform" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function isLightColor(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}
