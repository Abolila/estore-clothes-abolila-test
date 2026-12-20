'use client';

import { Fragment, useMemo, useState } from 'react';
import { Dialog, Transition, Tab } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import {
  SIZE_CHART_TABS,
  bottomsChartFor,
  clothingChartFor,
  resolveSizeChartKind,
  shoeChart,
  type SizeChartKind,
} from '@/lib/size-charts';

interface SizeChartModalProps {
  open: boolean;
  onClose: () => void;
  categorySlug?: string;
  gender?: string | null;
  outfitSlot?: string | null;
  productSizes?: string[];
}

type Unit = 'cm' | 'inches';

const cmToInches = (cm: number) => Math.round((cm / 2.54) * 10) / 10;

export default function SizeChartModal({
  open,
  onClose,
  categorySlug,
  gender,
  outfitSlot,
  productSizes,
}: SizeChartModalProps) {
  const t = useTranslations('sizeChart');
  const [unit, setUnit] = useState<Unit>('cm');

  const defaultKind = resolveSizeChartKind({
    categorySlug,
    gender,
    outfitSlot,
    sizes: productSizes,
  });
  const defaultIndex = Math.max(0, SIZE_CHART_TABS.indexOf(defaultKind));

  const tabs = useMemo(() => SIZE_CHART_TABS, []);

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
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

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b">
                  <Dialog.Title className="text-lg font-semibold">
                    {t('title')}
                  </Dialog.Title>
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-2 hover:bg-primary-100 rounded-lg transition-colors"
                    aria-label={t('close')}
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 md:p-6">
                  <div className="flex items-center justify-end gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => setUnit('cm')}
                      className={cn(
                        'px-3 py-1 text-sm rounded-lg transition-colors',
                        unit === 'cm'
                          ? 'bg-black text-white'
                          : 'bg-primary-100 hover:bg-primary-200'
                      )}
                    >
                      {t('cm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnit('inches')}
                      className={cn(
                        'px-3 py-1 text-sm rounded-lg transition-colors',
                        unit === 'inches'
                          ? 'bg-black text-white'
                          : 'bg-primary-100 hover:bg-primary-200'
                      )}
                    >
                      {t('inches')}
                    </button>
                  </div>

                  <Tab.Group defaultIndex={defaultIndex} key={defaultKind}>
                    <Tab.List className="flex flex-wrap gap-2 mb-6 border-b">
                      {tabs.map((cat) => (
                        <Tab
                          key={cat}
                          className={({ selected }) =>
                            cn(
                              'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
                              selected
                                ? 'border-black text-black'
                                : 'border-transparent text-primary-500 hover:text-black'
                            )
                          }
                        >
                          {t(cat)}
                        </Tab>
                      ))}
                    </Tab.List>

                    <Tab.Panels>
                      {tabs.map((cat) => (
                        <Tab.Panel key={cat}>
                          {cat === 'shoes' ? (
                            <ShoeTable unit={unit} productSizes={productSizes} t={t} />
                          ) : (
                            <ClothingTable
                              kind={cat}
                              gender={gender}
                              unit={unit}
                              t={t}
                            />
                          )}
                          <MeasureGuide kind={cat} t={t} />
                        </Tab.Panel>
                      ))}
                    </Tab.Panels>
                  </Tab.Group>

                  <p className="mt-4 text-sm text-primary-500 text-center">
                    {t('note')}
                  </p>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}

function ClothingTable({
  kind,
  gender,
  unit,
  t,
}: {
  kind: Exclude<SizeChartKind, 'shoes'>;
  gender?: string | null;
  unit: Unit;
  t: ReturnType<typeof useTranslations>;
}) {
  const data =
    kind === 'bottoms'
      ? bottomsChartFor(gender === 'women' ? 'women' : 'men')
      : clothingChartFor(kind);
  const measurementKeys = Object.keys(data.measurements);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b">
            <th className="text-start py-3 px-4 font-medium bg-primary-50">
              {t('size')}
            </th>
            {data.sizes.map((size) => (
              <th key={size} className="py-3 px-4 font-medium bg-primary-50 text-center">
                {size}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {measurementKeys.map((measurement) => (
            <tr key={measurement} className="border-b">
              <td className="py-3 px-4 font-medium">{t(measurement)}</td>
              {data.sizes.map((size) => {
                const value = data.measurements[measurement][size];
                const displayValue = unit === 'cm' ? value : cmToInches(value);
                return (
                  <td key={size} className="py-3 px-4 text-center">
                    {displayValue}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ShoeTable({
  unit,
  productSizes,
  t,
}: {
  unit: Unit;
  productSizes?: string[];
  t: ReturnType<typeof useTranslations>;
}) {
  const chart = shoeChart();
  const sizes =
    productSizes && productSizes.length > 0 && productSizes.every((s) => chart.footLength[s] != null)
      ? productSizes
      : chart.sizes;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b">
            <th className="text-start py-3 px-4 font-medium bg-primary-50">{t('euSize')}</th>
            <th className="py-3 px-4 font-medium bg-primary-50 text-center">{t('footLength')}</th>
          </tr>
        </thead>
        <tbody>
          {sizes.map((size) => {
            const cm = chart.footLength[size];
            if (cm == null) return null;
            const display = unit === 'cm' ? cm : cmToInches(cm);
            return (
              <tr key={size} className="border-b">
                <td className="py-3 px-4 font-medium">{size}</td>
                <td className="py-3 px-4 text-center">{display}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MeasureGuide({
  kind,
  t,
}: {
  kind: SizeChartKind;
  t: ReturnType<typeof useTranslations>;
}) {
  const steps =
    kind === 'shoes'
      ? [t('measureFoot1'), t('measureFoot2'), t('measureFoot3')]
      : kind === 'kids'
        ? [t('measureKids1'), t('measureKids2'), t('measureKids3')]
        : kind === 'bottoms'
          ? [t('measureWaist'), t('measureHips'), t('measureInseam')]
          : [t('measureChest'), t('measureWaist'), t('measureHips')];

  return (
    <div className="mt-6 p-4 bg-primary-50 rounded-lg">
      <h4 className="font-medium mb-3">{t('howToMeasure')}</h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-primary-600">
        {steps.map((step, i) => (
          <div key={step} className="flex items-start gap-2">
            <span className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs flex-shrink-0">
              {i + 1}
            </span>
            <span>{step}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
