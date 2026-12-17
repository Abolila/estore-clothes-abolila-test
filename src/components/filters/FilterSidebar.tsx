'use client';

import { Fragment, useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Dialog, Transition, Disclosure } from '@headlessui/react';
import { useTranslations } from 'next-intl';
import {
  XMarkIcon,
  ChevronDownIcon,
  FunnelIcon,
  AdjustmentsHorizontalIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

/**
 * Filter configuration
 */
interface FilterConfig {
  categories: { slug: string; name: string; count: number }[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  priceRange: { min: number; max: number };
}

interface FilterSidebarProps {
  config: FilterConfig;
  /** Whether to show as drawer on mobile */
  asDrawer?: boolean;
  className?: string;
}

/**
 * FilterSidebar - Product filter component
 * 
 * Features:
 * - Category filter with counts
 * - Price range slider
 * - Size checkboxes
 * - Color selection with dots
 * - Availability toggle
 * - URL-based persistence
 * 
 * @example
 * ```tsx
 * <FilterSidebar
 *   config={{
 *     categories: [{ slug: 'men', name: 'Men', count: 42 }],
 *     sizes: ['S', 'M', 'L', 'XL'],
 *     colors: [{ name: 'Black', hex: '#000' }],
 *     priceRange: { min: 0, max: 500 }
 *   }}
 * />
 * ```
 */
export default function FilterSidebar({ config, asDrawer, className }: FilterSidebarProps) {
  const t = useTranslations('filters');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState({
    category: searchParams.get('category') || '',
    minPrice: Number(searchParams.get('minPrice')) || config.priceRange.min,
    maxPrice: Number(searchParams.get('maxPrice')) || config.priceRange.max,
    sizes: searchParams.get('size')?.split(',').filter(Boolean) || [],
    colors: searchParams.get('color')?.split(',').filter(Boolean) || [],
    inStock: searchParams.get('inStock') === 'true',
  });

  const updateUrl = (filters: typeof localFilters) => {
    const params = new URLSearchParams();
    
    if (filters.category) params.set('category', filters.category);
    if (filters.minPrice > config.priceRange.min) params.set('minPrice', String(filters.minPrice));
    if (filters.maxPrice < config.priceRange.max) params.set('maxPrice', String(filters.maxPrice));
    if (filters.sizes.length) params.set('size', filters.sizes.join(','));
    if (filters.colors.length) params.set('color', filters.colors.join(','));
    if (filters.inStock) params.set('inStock', 'true');

    const search = params.toString();
    router.push(`${pathname}${search ? `?${search}` : ''}`);
  };

  const clearFilters = () => {
    setLocalFilters({
      category: '',
      minPrice: config.priceRange.min,
      maxPrice: config.priceRange.max,
      sizes: [],
      colors: [],
      inStock: false,
    });
    router.push(pathname);
  };

  const hasActiveFilters = 
    localFilters.category ||
    localFilters.minPrice > config.priceRange.min ||
    localFilters.maxPrice < config.priceRange.max ||
    localFilters.sizes.length > 0 ||
    localFilters.colors.length > 0 ||
    localFilters.inStock;

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Header with clear */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg flex items-center gap-2">
          <AdjustmentsHorizontalIcon className="w-5 h-5" />
          {t('filters' as any) || 'Filters'}
        </h3>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-primary-500 hover:text-black"
          >
            {tCommon('clearFilters')}
          </button>
        )}
      </div>

      {/* Categories */}
      <Disclosure defaultOpen>
        {({ open }) => (
          <>
            <Disclosure.Button className="flex items-center justify-between w-full py-2 border-b">
              <span className="font-medium">{t('category')}</span>
              <ChevronDownIcon className={cn('w-4 h-4 transition-transform', open && 'rotate-180')} />
            </Disclosure.Button>
            <Disclosure.Panel className="py-3 space-y-2">
              {config.categories.map((cat) => (
                <label
                  key={cat.slug}
                  className="flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="category"
                      checked={localFilters.category === cat.slug}
                      onChange={() => {
                        const updated = { ...localFilters, category: cat.slug };
                        setLocalFilters(updated);
                        updateUrl(updated);
                      }}
                      className="w-4 h-4 accent-black"
                    />
                    <span className="group-hover:text-black">{cat.name}</span>
                  </div>
                  <span className="text-sm text-primary-400">({cat.count})</span>
                </label>
              ))}
            </Disclosure.Panel>
          </>
        )}
      </Disclosure>

      {/* Price Range */}
      <Disclosure defaultOpen>
        {({ open }) => (
          <>
            <Disclosure.Button className="flex items-center justify-between w-full py-2 border-b">
              <span className="font-medium">{t('priceRange')}</span>
              <ChevronDownIcon className={cn('w-4 h-4 transition-transform', open && 'rotate-180')} />
            </Disclosure.Button>
            <Disclosure.Panel className="py-3 space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="text-xs text-primary-500">Min</label>
                  <input
                    type="number"
                    value={localFilters.minPrice}
                    onChange={(e) => setLocalFilters({ ...localFilters, minPrice: Number(e.target.value) })}
                    onBlur={() => updateUrl(localFilters)}
                    min={config.priceRange.min}
                    max={localFilters.maxPrice}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <span className="text-primary-400">-</span>
                <div className="flex-1">
                  <label className="text-xs text-primary-500">Max</label>
                  <input
                    type="number"
                    value={localFilters.maxPrice}
                    onChange={(e) => setLocalFilters({ ...localFilters, maxPrice: Number(e.target.value) })}
                    onBlur={() => updateUrl(localFilters)}
                    min={localFilters.minPrice}
                    max={config.priceRange.max}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <input
                type="range"
                min={config.priceRange.min}
                max={config.priceRange.max}
                value={localFilters.maxPrice}
                onChange={(e) => {
                  const updated = { ...localFilters, maxPrice: Number(e.target.value) };
                  setLocalFilters(updated);
                }}
                onMouseUp={() => updateUrl(localFilters)}
                className="w-full accent-black"
              />
            </Disclosure.Panel>
          </>
        )}
      </Disclosure>

      {/* Sizes */}
      <Disclosure defaultOpen>
        {({ open }) => (
          <>
            <Disclosure.Button className="flex items-center justify-between w-full py-2 border-b">
              <span className="font-medium">{t('size')}</span>
              <ChevronDownIcon className={cn('w-4 h-4 transition-transform', open && 'rotate-180')} />
            </Disclosure.Button>
            <Disclosure.Panel className="py-3">
              <div className="flex flex-wrap gap-2">
                {config.sizes.map((size) => {
                  const isSelected = localFilters.sizes.includes(size);
                  return (
                    <button
                      key={size}
                      onClick={() => {
                        const updated = {
                          ...localFilters,
                          sizes: isSelected
                            ? localFilters.sizes.filter(s => s !== size)
                            : [...localFilters.sizes, size],
                        };
                        setLocalFilters(updated);
                        updateUrl(updated);
                      }}
                      className={cn(
                        'px-3 py-1.5 border rounded-lg text-sm transition-colors',
                        isSelected ? 'bg-black text-white border-black' : 'hover:border-black'
                      )}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </Disclosure.Panel>
          </>
        )}
      </Disclosure>

      {/* Colors */}
      <Disclosure defaultOpen>
        {({ open }) => (
          <>
            <Disclosure.Button className="flex items-center justify-between w-full py-2 border-b">
              <span className="font-medium">{t('color')}</span>
              <ChevronDownIcon className={cn('w-4 h-4 transition-transform', open && 'rotate-180')} />
            </Disclosure.Button>
            <Disclosure.Panel className="py-3">
              <div className="flex flex-wrap gap-2">
                {config.colors.map((color) => {
                  const isSelected = localFilters.colors.includes(color.name);
                  return (
                    <button
                      key={color.name}
                      title={color.name}
                      onClick={() => {
                        const updated = {
                          ...localFilters,
                          colors: isSelected
                            ? localFilters.colors.filter(c => c !== color.name)
                            : [...localFilters.colors, color.name],
                        };
                        setLocalFilters(updated);
                        updateUrl(updated);
                      }}
                      className={cn(
                        'w-8 h-8 rounded-full border-2 transition-all',
                        isSelected ? 'ring-2 ring-black ring-offset-2' : 'hover:scale-110'
                      )}
                      style={{ backgroundColor: color.hex }}
                    />
                  );
                })}
              </div>
            </Disclosure.Panel>
          </>
        )}
      </Disclosure>

      {/* Availability */}
      <div className="flex items-center justify-between py-2">
        <span className="font-medium">{t('inStockOnly')}</span>
        <button
          onClick={() => {
            const updated = { ...localFilters, inStock: !localFilters.inStock };
            setLocalFilters(updated);
            updateUrl(updated);
          }}
          className={cn(
            'relative w-11 h-6 rounded-full transition-colors',
            localFilters.inStock ? 'bg-black' : 'bg-primary-200'
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow',
              localFilters.inStock && 'translate-x-5'
            )}
          />
        </button>
      </div>
    </div>
  );

  // Mobile drawer
  if (asDrawer) {
    return (
      <>
        <button
          onClick={() => setIsDrawerOpen(true)}
          className="lg:hidden flex items-center gap-2 px-4 py-2 border rounded-lg"
        >
          <FunnelIcon className="w-5 h-5" />
          {tCommon('filters')}
          {hasActiveFilters && (
            <span className="w-5 h-5 bg-black text-white text-xs rounded-full flex items-center justify-center">
              {localFilters.sizes.length + localFilters.colors.length + (localFilters.category ? 1 : 0)}
            </span>
          )}
        </button>

        <Transition show={isDrawerOpen} as={Fragment}>
          <Dialog onClose={() => setIsDrawerOpen(false)} className="relative z-50 lg:hidden">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0"
              enterTo="opacity-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <div className="fixed inset-0 bg-black/50" />
            </Transition.Child>

            <div className="fixed inset-0">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="ease-in duration-200"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="fixed top-0 right-0 bottom-0 w-80 max-w-full bg-white shadow-xl overflow-y-auto">
                  <div className="sticky top-0 bg-white z-10 flex items-center justify-between p-4 border-b">
                    <Dialog.Title className="font-semibold">{tCommon('filters')}</Dialog.Title>
                    <button
                      onClick={() => setIsDrawerOpen(false)}
                      className="p-2 hover:bg-primary-100 rounded-lg"
                    >
                      <XMarkIcon className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-4">
                    <FilterContent />
                  </div>
                  <div className="sticky bottom-0 bg-white border-t p-4">
                    <button
                      onClick={() => setIsDrawerOpen(false)}
                      className="w-full btn btn-primary"
                    >
                      {tCommon('applyFilters')}
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </Dialog>
        </Transition>

        {/* Desktop sidebar */}
        <aside className={cn('hidden lg:block w-64 flex-shrink-0', className)}>
          <FilterContent />
        </aside>
      </>
    );
  }

  return (
    <aside className={cn('w-64 flex-shrink-0', className)}>
      <FilterContent />
    </aside>
  );
}
