'use client';

import { useMemo, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';
import {
  clothingChartFor,
  resolveSizeChartKind,
  shoeChart,
  bottomsChartFor,
} from '@/lib/size-charts';

interface SizeAdvisorProps {
  open: boolean;
  onClose: () => void;
  productCategory: 'men' | 'women' | 'kids';
  availableSizes: string[];
  onSizeSelect: (size: string) => void;
  categorySlug?: string;
  outfitSlot?: string | null;
}

function closestSize(
  sizes: string[],
  chart: Record<string, number>,
  value: number,
  fit: 'slim' | 'regular' | 'relaxed',
): string | null {
  const available = sizes.filter((s) => chart[s] != null);
  if (!available.length || !Number.isFinite(value) || value <= 0) return null;
  let best = available[0];
  let bestDiff = Math.abs(chart[best] - value);
  for (const size of available) {
    const diff = Math.abs(chart[size] - value);
    if (diff < bestDiff) {
      best = size;
      bestDiff = diff;
    }
  }
  const idx = available.indexOf(best);
  if (fit === 'relaxed' && idx < available.length - 1) return available[idx + 1];
  if (fit === 'slim' && idx > 0) return available[idx - 1];
  return best;
}

export default function SizeAdvisor({
  open,
  onClose,
  productCategory,
  availableSizes,
  onSizeSelect,
  categorySlug,
  outfitSlot,
}: SizeAdvisorProps) {
  const t = useTranslations('sizeGuide');
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [foot, setFoot] = useState('');
  const [fit, setFit] = useState<'slim' | 'regular' | 'relaxed'>('regular');

  const kind = resolveSizeChartKind({
    categorySlug,
    gender: productCategory,
    outfitSlot,
    sizes: availableSizes,
  });

  const estimate = useMemo(() => {
    if (kind === 'shoes') {
      return closestSize(availableSizes, shoeChart().footLength, Number(foot), 'regular');
    }
    const chart =
      kind === 'bottoms'
        ? bottomsChartFor(productCategory === 'women' ? 'women' : 'men')
        : clothingChartFor(kind === 'kids' ? 'kids' : kind === 'women' ? 'women' : 'men');
    const measure = kind === 'bottoms' ? Number(waist) : Number(chest || waist);
    const key = kind === 'bottoms' ? 'waist' : chest ? 'chest' : 'waist';
    const row = chart.measurements[key] || chart.measurements.chest || chart.measurements.waist;
    if (!row) return null;
    return closestSize(availableSizes, row, measure, fit);
  }, [kind, availableSizes, chest, waist, foot, fit, productCategory]);

  const enough =
    kind === 'shoes' ? Number(foot) > 0 : Number(chest) > 0 || Number(waist) > 0;

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
        <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
          <div className="fixed inset-0 bg-black/50" />
        </Transition.Child>
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Dialog.Panel className="w-full max-w-md rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b p-4">
                <Dialog.Title className="text-lg font-semibold">{t('title')}</Dialog.Title>
                <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-primary-100" aria-label={t('close')}>
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4 p-6">
                <p className="text-sm text-neutral-600">{t('intro')}</p>
                {kind === 'shoes' ? (
                  <label className="block text-sm">
                    {t('foot')}
                    <input type="number" inputMode="decimal" value={foot} onChange={(e) => setFoot(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" />
                  </label>
                ) : (
                  <>
                    {kind !== 'bottoms' && (
                      <label className="block text-sm">
                        {t('chest')}
                        <input type="number" inputMode="decimal" value={chest} onChange={(e) => setChest(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" />
                      </label>
                    )}
                    <label className="block text-sm">
                      {t('waist')}
                      <input type="number" inputMode="decimal" value={waist} onChange={(e) => setWaist(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" />
                    </label>
                    <fieldset>
                      <legend className="mb-2 text-sm font-medium">{t('fit')}</legend>
                      <div className="flex gap-2">
                        {(['slim', 'regular', 'relaxed'] as const).map((value) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setFit(value)}
                            className={`min-h-[44px] flex-1 rounded-lg border px-2 text-sm ${fit === value ? 'border-black bg-black text-white' : 'border-neutral-300'}`}
                          >
                            {t(value)}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </>
                )}
                {!enough ? (
                  <p className="text-sm text-neutral-600">{t('unavailable')}</p>
                ) : estimate ? (
                  <div className="rounded-lg bg-neutral-50 p-4 text-center">
                    <p className="text-sm text-neutral-600">{t('estimateLabel')}</p>
                    <p className="mt-1 text-3xl font-bold">{estimate}</p>
                    <p className="mt-2 text-xs text-neutral-500">{t('noGuarantee')}</p>
                    <button
                      type="button"
                      className="mt-4 w-full rounded-lg bg-black py-3 text-white"
                      onClick={() => {
                        onSizeSelect(estimate);
                        onClose();
                      }}
                    >
                      {t('useSize', { size: estimate })}
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-neutral-600">{t('unavailable')}</p>
                )}
              </div>
            </Dialog.Panel>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
