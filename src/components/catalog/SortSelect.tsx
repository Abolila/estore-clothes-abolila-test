'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

interface SortSelectProps {
  defaultValue?: string;
  className?: string;
}

export default function SortSelect({ defaultValue = 'newest', className }: SortSelectProps) {
  const t = useTranslations('filters');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', value);
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <select
      defaultValue={defaultValue}
      onChange={(e) => onChange(e.target.value)}
      className={
        className ??
        'px-4 py-2 border border-primary-200 rounded-lg focus:outline-none focus:border-black'
      }
      aria-label={t('sortBy')}
    >
      <option value="newest">{t('sortNewest')}</option>
      <option value="price-asc">{t('sortPriceLow')}</option>
      <option value="price-desc">{t('sortPriceHigh')}</option>
      <option value="best-sellers">{t('sortPopular')}</option>
    </select>
  );
}