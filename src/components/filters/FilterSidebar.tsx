'use client';

import { Fragment, useState } from 'react';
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
import { filterFacets } from '@/config/store.config';

export interface FilterConfig {
  categories: { slug: string; name: string; count: number }[];
  genders?: { value: string; label: string; count?: number }[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  priceRange: { min: number; max: number };
  styles?: string[];
  materials?: string[];
  fits?: string[];
  seasons?: string[];
}

interface FilterSidebarProps {
  config: FilterConfig;
  asDrawer?: boolean;
  className?: string;
  /** Hide category group when already on a category page */
  hideCategory?: boolean;
}

type LocalFilters = {
  category: string;
  gender: string[];
  minPrice: number;
  maxPrice: number;
  sizes: string[];
  colors: string[];
  styles: string[];
  materials: string[];
  fits: string[];
  seasons: string[];
  onSale: boolean;
  inStock: boolean;
};

function splitParam(v: string | null) {
  return v?.split(',').filter(Boolean) || [];
}

export default function FilterSidebar({
  config,
  asDrawer,
  className,
  hideCategory,
}: FilterSidebarProps) {
  const t = useTranslations('filters');
  const tCommon = useTranslations('common');
  const tCat = useTranslations('categories');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState<LocalFilters>({
    category: searchParams.get('category') || '',
    gender: splitParam(searchParams.get('gender')),
    minPrice: Number(searchParams.get('minPrice')) || config.priceRange.min,
    maxPrice: Number(searchParams.get('maxPrice')) || config.priceRange.max,
    sizes: splitParam(searchParams.get('size')),
    colors: splitParam(searchParams.get('color')),
    styles: splitParam(searchParams.get('style')),
    materials: splitParam(searchParams.get('material')),
    fits: splitParam(searchParams.get('fit')),
    seasons: splitParam(searchParams.get('season')),
    onSale: searchParams.get('onSale') === 'true',
    inStock: searchParams.get('inStock') === 'true',
  });

  const updateUrl = (filters: LocalFilters) => {
    const params = new URLSearchParams(searchParams.toString());
    const setOrDel = (key: string, value: string | null) => {
      if (value) params.set(key, value);
      else params.delete(key);
    };
    // Keep search/sort/page semantics: reset page on filter change
    params.delete('page');
    setOrDel('category', filters.category || null);
    setOrDel('gender', filters.gender.length ? filters.gender.join(',') : null);
    setOrDel(
      'minPrice',
      filters.minPrice > config.priceRange.min ? String(filters.minPrice) : null,
    );
    setOrDel(
      'maxPrice',
      filters.maxPrice < config.priceRange.max ? String(filters.maxPrice) : null,
    );
    setOrDel('size', filters.sizes.length ? filters.sizes.join(',') : null);
    setOrDel('color', filters.colors.length ? filters.colors.join(',') : null);
    setOrDel('style', filters.styles.length ? filters.styles.join(',') : null);
    setOrDel(
      'material',
      filters.materials.length ? filters.materials.join(',') : null,
    );
    setOrDel('fit', filters.fits.length ? filters.fits.join(',') : null);
    setOrDel('season', filters.seasons.length ? filters.seasons.join(',') : null);
    setOrDel('onSale', filters.onSale ? 'true' : null);
    setOrDel('inStock', filters.inStock ? 'true' : null);

    const search = params.toString();
    router.push(`${pathname}${search ? `?${search}` : ''}`);
  };

  const clearFilters = () => {
    const cleared: LocalFilters = {
      category: '',
      gender: [],
      minPrice: config.priceRange.min,
      maxPrice: config.priceRange.max,
      sizes: [],
      colors: [],
      styles: [],
      materials: [],
      fits: [],
      seasons: [],
      onSale: false,
      inStock: false,
    };
    setLocalFilters(cleared);
    const params = new URLSearchParams(searchParams.toString());
    for (const key of [
      'category',
      'gender',
      'minPrice',
      'maxPrice',
      'size',
      'color',
      'style',
      'material',
      'fit',
      'season',
      'onSale',
      'inStock',
      'page',
    ]) {
      params.delete(key);
    }
    const search = params.toString();
    router.push(`${pathname}${search ? `?${search}` : ''}`);
  };

  const activeCount =
    (localFilters.category ? 1 : 0) +
    localFilters.gender.length +
    localFilters.sizes.length +
    localFilters.colors.length +
    localFilters.styles.length +
    localFilters.materials.length +
    localFilters.fits.length +
    localFilters.seasons.length +
    (localFilters.onSale ? 1 : 0) +
    (localFilters.inStock ? 1 : 0) +
    (localFilters.minPrice > config.priceRange.min ? 1 : 0) +
    (localFilters.maxPrice < config.priceRange.max ? 1 : 0);

  const hasActiveFilters = activeCount > 0;

  const toggleMulti = (
    key: keyof Pick<
      LocalFilters,
      'gender' | 'sizes' | 'colors' | 'styles' | 'materials' | 'fits' | 'seasons'
    >,
    value: string,
  ) => {
    const list = localFilters[key];
    const updated = {
      ...localFilters,
      [key]: list.includes(value) ? list.filter((x) => x !== value) : [...list, value],
    };
    setLocalFilters(updated);
    updateUrl(updated);
  };

  const styles = config.styles ?? filterFacets.styles;
  const materials = config.materials ?? filterFacets.materials;
  const fits = config.fits ?? filterFacets.fits;
  const seasons = config.seasons ?? filterFacets.seasons;
  const genders: { value: string; label: string; count?: number }[] =
    config.genders ??
    (['men', 'women', 'kids', 'unisex'] as const).map((value) => ({
      value,
      label: tCat.has(value) ? tCat(value) : value,
    }));

  const chipLabel = (key: string, value: string) => {
    if (key === 'category') {
      const cat = config.categories.find((c) => c.slug === value);
      return cat?.name || value;
    }
    if (t.has(`${key}.${value}` as never)) return t(`${key}.${value}` as never);
    return value;
  };

  const chips: { key: string; value: string; clear: () => void }[] = [];
  if (localFilters.category)
    chips.push({
      key: 'category',
      value: localFilters.category,
      clear: () => {
        const u = { ...localFilters, category: '' };
        setLocalFilters(u);
        updateUrl(u);
      },
    });
  for (const g of localFilters.gender)
    chips.push({
      key: 'gender',
      value: g,
      clear: () => toggleMulti('gender', g),
    });
  for (const s of localFilters.sizes)
    chips.push({ key: 'size', value: s, clear: () => toggleMulti('sizes', s) });
  for (const c of localFilters.colors)
    chips.push({ key: 'color', value: c, clear: () => toggleMulti('colors', c) });
  for (const s of localFilters.styles)
    chips.push({ key: 'style', value: s, clear: () => toggleMulti('styles', s) });
  for (const m of localFilters.materials)
    chips.push({
      key: 'material',
      value: m,
      clear: () => toggleMulti('materials', m),
    });
  for (const f of localFilters.fits)
    chips.push({ key: 'fit', value: f, clear: () => toggleMulti('fits', f) });
  for (const s of localFilters.seasons)
    chips.push({ key: 'season', value: s, clear: () => toggleMulti('seasons', s) });
  if (localFilters.onSale)
    chips.push({
      key: 'onSale',
      value: 'on',
      clear: () => {
        const u = { ...localFilters, onSale: false };
        setLocalFilters(u);
        updateUrl(u);
      },
    });
  if (localFilters.inStock)
    chips.push({
      key: 'inStock',
      value: 'on',
      clear: () => {
        const u = { ...localFilters, inStock: false };
        setLocalFilters(u);
        updateUrl(u);
      },
    });

  const FacetDisclosure = ({
    title,
    children,
    defaultOpen = false,
  }: {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
  }) => (
    <Disclosure defaultOpen={defaultOpen}>
      {({ open }) => (
        <>
          <Disclosure.Button className="flex min-h-[44px] w-full items-center justify-between border-b py-2">
            <span className="font-medium">{title}</span>
            <ChevronDownIcon
              className={cn('h-4 w-4 transition-transform', open && 'rotate-180')}
            />
          </Disclosure.Button>
          <Disclosure.Panel className="space-y-2 py-3">{children}</Disclosure.Panel>
        </>
      )}
    </Disclosure>
  );

  const CheckRow = ({
    checked,
    label,
    onChange,
    count,
  }: {
    checked: boolean;
    label: string;
    onChange: () => void;
    count?: number;
  }) => (
    <label className="group flex min-h-[44px] cursor-pointer items-center justify-between gap-2">
      <span className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="h-4 w-4 accent-black"
        />
        <span className="group-hover:text-black">{label}</span>
      </span>
      {count != null && (
        <span className="text-sm text-primary-400">({count})</span>
      )}
    </label>
  );

  const FilterContent = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <AdjustmentsHorizontalIcon className="h-5 w-5" />
          {t('title')}
        </h3>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-[44px] px-2 text-sm text-primary-500 hover:text-black"
          >
            {tCommon('clearFilters')}
          </button>
        )}
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label={t('activeFilters')}>
          {chips.map((chip) => (
            <button
              key={`${chip.key}-${chip.value}`}
              type="button"
              onClick={chip.clear}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-neutral-300 bg-neutral-50 px-3 text-sm hover:border-black"
            >
              <span>
                {chip.key === 'onSale'
                  ? t('onSale')
                  : chip.key === 'inStock'
                    ? t('inStockOnly')
                    : chipLabel(chip.key, chip.value)}
              </span>
              <XMarkIcon className="h-4 w-4" aria-hidden />
            </button>
          ))}
        </div>
      )}

      {!hideCategory && (
        <FacetDisclosure title={t('category')} defaultOpen>
          {config.categories.map((cat) => (
            <label
              key={cat.slug}
              className="group flex min-h-[44px] cursor-pointer items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="category"
                  checked={localFilters.category === cat.slug}
                  onChange={() => {
                    const updated = { ...localFilters, category: cat.slug };
                    setLocalFilters(updated);
                    updateUrl(updated);
                  }}
                  className="h-4 w-4 accent-black"
                />
                <span className="group-hover:text-black">{cat.name}</span>
              </span>
              <span className="text-sm text-primary-400">({cat.count})</span>
            </label>
          ))}
        </FacetDisclosure>
      )}

      <FacetDisclosure title={t('gender')} defaultOpen>
        {genders.map((g) => (
          <CheckRow
            key={g.value}
            checked={localFilters.gender.includes(g.value)}
            label={g.label}
            count={g.count}
            onChange={() => toggleMulti('gender', g.value)}
          />
        ))}
      </FacetDisclosure>

      <FacetDisclosure title={t('priceRange')} defaultOpen>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="text-xs text-primary-500">{t('minPrice')}</label>
            <input
              type="number"
              value={localFilters.minPrice}
              onChange={(e) =>
                setLocalFilters({
                  ...localFilters,
                  minPrice: Number(e.target.value),
                })
              }
              onBlur={() => updateUrl(localFilters)}
              min={config.priceRange.min}
              max={localFilters.maxPrice}
              className="min-h-[44px] w-full rounded-lg border px-3 py-2"
            />
          </div>
          <span className="text-primary-400">-</span>
          <div className="flex-1">
            <label className="text-xs text-primary-500">{t('maxPrice')}</label>
            <input
              type="number"
              value={localFilters.maxPrice}
              onChange={(e) =>
                setLocalFilters({
                  ...localFilters,
                  maxPrice: Number(e.target.value),
                })
              }
              onBlur={() => updateUrl(localFilters)}
              min={localFilters.minPrice}
              max={config.priceRange.max}
              className="min-h-[44px] w-full rounded-lg border px-3 py-2"
            />
          </div>
        </div>
      </FacetDisclosure>

      <FacetDisclosure title={t('size')} defaultOpen>
        <div className="flex flex-wrap gap-2">
          {config.sizes.map((size) => {
            const isSelected = localFilters.sizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleMulti('sizes', size)}
                className={cn(
                  'min-h-[44px] min-w-[44px] rounded-lg border px-3 text-sm transition-colors',
                  isSelected
                    ? 'border-black bg-black text-white'
                    : 'hover:border-black',
                )}
              >
                {size}
              </button>
            );
          })}
        </div>
      </FacetDisclosure>

      <FacetDisclosure title={t('color')} defaultOpen>
        <div className="flex flex-wrap gap-2">
          {config.colors.map((color) => {
            const isSelected = localFilters.colors.includes(color.name);
            return (
              <button
                key={color.name}
                type="button"
                title={color.name}
                aria-label={color.name}
                aria-pressed={isSelected}
                onClick={() => toggleMulti('colors', color.name)}
                className={cn(
                  'h-11 w-11 rounded-full border-2 transition-all',
                  isSelected
                    ? 'ring-2 ring-black ring-offset-2'
                    : 'hover:scale-110',
                )}
                style={{ backgroundColor: color.hex }}
              />
            );
          })}
        </div>
      </FacetDisclosure>

      <FacetDisclosure title={t('styleLabel')}>
        {styles.map((style) => (
          <CheckRow
            key={style}
            checked={localFilters.styles.includes(style)}
            label={t(`style.${style}` as never)}
            onChange={() => toggleMulti('styles', style)}
          />
        ))}
      </FacetDisclosure>

      <FacetDisclosure title={t('materialLabel')}>
        {materials.map((material) => (
          <CheckRow
            key={material}
            checked={localFilters.materials.includes(material)}
            label={t(`material.${material}` as never)}
            onChange={() => toggleMulti('materials', material)}
          />
        ))}
      </FacetDisclosure>

      <FacetDisclosure title={t('fitLabel')}>
        {fits.map((fit) => (
          <CheckRow
            key={fit}
            checked={localFilters.fits.includes(fit)}
            label={t(`fit.${fit}` as never)}
            onChange={() => toggleMulti('fits', fit)}
          />
        ))}
      </FacetDisclosure>

      <FacetDisclosure title={t('seasonLabel')}>
        {seasons.map((season) => (
          <CheckRow
            key={season}
            checked={localFilters.seasons.includes(season)}
            label={t(`season.${season}` as never)}
            onChange={() => toggleMulti('seasons', season)}
          />
        ))}
      </FacetDisclosure>

      <div className="flex min-h-[44px] items-center justify-between py-2">
        <span className="font-medium">{t('onSale')}</span>
        <button
          type="button"
          role="switch"
          aria-checked={localFilters.onSale}
          onClick={() => {
            const updated = { ...localFilters, onSale: !localFilters.onSale };
            setLocalFilters(updated);
            updateUrl(updated);
          }}
          className={cn(
            'relative h-6 w-11 rounded-full transition-colors',
            localFilters.onSale ? 'bg-black' : 'bg-primary-200',
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
              localFilters.onSale && 'translate-x-5',
            )}
          />
        </button>
      </div>

      <div className="flex min-h-[44px] items-center justify-between py-2">
        <span className="font-medium">{t('inStockOnly')}</span>
        <button
          type="button"
          role="switch"
          aria-checked={localFilters.inStock}
          onClick={() => {
            const updated = { ...localFilters, inStock: !localFilters.inStock };
            setLocalFilters(updated);
            updateUrl(updated);
          }}
          className={cn(
            'relative h-6 w-11 rounded-full transition-colors',
            localFilters.inStock ? 'bg-black' : 'bg-primary-200',
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
              localFilters.inStock && 'translate-x-5',
            )}
          />
        </button>
      </div>
    </div>
  );

  if (asDrawer) {
    return (
      <>
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          className="flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 lg:hidden"
        >
          <FunnelIcon className="h-5 w-5" />
          {tCommon('filters')}
          {hasActiveFilters && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black text-xs text-white">
              {activeCount}
            </span>
          )}
        </button>

        <Transition show={isDrawerOpen} as={Fragment}>
          <Dialog
            onClose={() => setIsDrawerOpen(false)}
            className="relative z-50 lg:hidden"
          >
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
                <Dialog.Panel className="fixed top-0 right-0 bottom-0 w-80 max-w-full overflow-y-auto bg-white shadow-xl">
                  <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-4">
                    <Dialog.Title className="font-semibold">
                      {tCommon('filters')}
                    </Dialog.Title>
                    <button
                      type="button"
                      onClick={() => setIsDrawerOpen(false)}
                      className="rounded-lg p-2 hover:bg-primary-100"
                      aria-label={tCommon('close')}
                    >
                      <XMarkIcon className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="p-4">
                    <FilterContent />
                  </div>
                  <div className="sticky bottom-0 border-t bg-white p-4">
                    <button
                      type="button"
                      onClick={() => setIsDrawerOpen(false)}
                      className="btn btn-primary min-h-[44px] w-full"
                    >
                      {tCommon('applyFilters')}
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </Dialog>
        </Transition>

        <aside className={cn('hidden w-64 flex-shrink-0 lg:block', className)}>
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
