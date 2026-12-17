'use client';

import { Fragment, useState } from 'react';
import { Dialog, Transition, Tab } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface SizeChartModalProps {
  open: boolean;
  onClose: () => void;
  categorySlug?: string;
}

type Unit = 'cm' | 'inches';

const sizeData = {
  men: {
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    measurements: {
      chest: { S: 96, M: 102, L: 108, XL: 114, XXL: 120 },
      waist: { S: 80, M: 86, L: 92, XL: 98, XXL: 104 },
      hips: { S: 100, M: 106, L: 112, XL: 118, XXL: 124 },
    },
  },
  women: {
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    measurements: {
      chest: { XS: 82, S: 86, M: 90, L: 96, XL: 102 },
      waist: { XS: 64, S: 68, M: 72, L: 78, XL: 84 },
      hips: { XS: 88, S: 92, M: 96, L: 102, XL: 108 },
    },
  },
  kids: {
    sizes: ['3-4Y', '5-6Y', '7-8Y', '9-10Y', '11-12Y'],
    measurements: {
      chest: { '3-4Y': 56, '5-6Y': 60, '7-8Y': 66, '9-10Y': 72, '11-12Y': 78 },
      waist: { '3-4Y': 52, '5-6Y': 54, '7-8Y': 56, '9-10Y': 60, '11-12Y': 64 },
      length: { '3-4Y': 38, '5-6Y': 44, '7-8Y': 50, '9-10Y': 56, '11-12Y': 62 },
    },
  },
};

const cmToInches = (cm: number) => Math.round(cm / 2.54 * 10) / 10;

export default function SizeChartModal({ open, onClose, categorySlug }: SizeChartModalProps) {
  const t = useTranslations('sizeChart');
  const [unit, setUnit] = useState<Unit>('cm');

  const categories = Object.keys(sizeData) as Array<keyof typeof sizeData>;
  const defaultIndex = categorySlug 
    ? categories.indexOf(categorySlug as keyof typeof sizeData)
    : 0;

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
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                  <Dialog.Title className="text-lg font-semibold">
                    {t('title')}
                  </Dialog.Title>
                  <button
                    onClick={onClose}
                    className="p-2 hover:bg-primary-100 rounded-lg transition-colors"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 md:p-6">
                  {/* Unit Toggle */}
                  <div className="flex items-center justify-end gap-2 mb-4">
                    <button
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

                  {/* Category Tabs */}
                  <Tab.Group defaultIndex={Math.max(0, defaultIndex)}>
                    <Tab.List className="flex gap-2 mb-6 border-b">
                      {categories.map((cat) => (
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
                      {categories.map((cat) => {
                        const data = sizeData[cat];
                        const measurementKeys = Object.keys(data.measurements) as Array<keyof typeof data.measurements>;

                        return (
                          <Tab.Panel key={cat}>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b">
                                    <th className="text-left py-3 px-4 font-medium bg-primary-50">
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
                                      <td className="py-3 px-4 font-medium capitalize">
                                        {t(measurement)}
                                      </td>
                                      {data.sizes.map((size) => {
                                        const value = (data.measurements[measurement] as Record<string, number>)[size];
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

                            {/* Visual Guide */}
                            <div className="mt-6 p-4 bg-primary-50 rounded-lg">
                              <h4 className="font-medium mb-3">How to Measure</h4>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-primary-600">
                                <div className="flex items-start gap-2">
                                  <span className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs flex-shrink-0">1</span>
                                  <span><strong>Chest:</strong> Measure around the fullest part</span>
                                </div>
                                <div className="flex items-start gap-2">
                                  <span className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs flex-shrink-0">2</span>
                                  <span><strong>Waist:</strong> Measure at natural waistline</span>
                                </div>
                                <div className="flex items-start gap-2">
                                  <span className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs flex-shrink-0">3</span>
                                  <span><strong>Hips:</strong> Measure at widest point</span>
                                </div>
                              </div>
                            </div>
                          </Tab.Panel>
                        );
                      })}
                    </Tab.Panels>
                  </Tab.Group>

                  {/* Note */}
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
