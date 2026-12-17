'use client';

import { Fragment } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { Menu, Transition } from '@headlessui/react';
import { GlobeAltIcon } from '@heroicons/react/24/outline';
import { locales, type Locale } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const localeNames: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
  he: 'עברית',
};

export default function LocaleSwitcher() {
  const { locale } = useParams();
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (newLocale: Locale) => {
    const segments = pathname.split('/');
    segments[1] = newLocale;
    router.push(segments.join('/'));
  };

  return (
    <Menu as="div" className="relative">
      <Menu.Button className="p-2 hover:bg-primary-100 rounded-lg transition-colors flex items-center gap-1">
        <GlobeAltIcon className="w-5 h-5" />
        <span className="hidden sm:inline text-sm uppercase">{locale}</span>
      </Menu.Button>
      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute right-0 mt-2 w-40 bg-white border border-primary-100 rounded-lg shadow-lg overflow-hidden z-50">
          {locales.map((loc) => (
            <Menu.Item key={loc}>
              {({ active }) => (
                <button
                  onClick={() => switchLocale(loc)}
                  className={cn(
                    'w-full px-4 py-2 text-left transition-colors',
                    active && 'bg-primary-50',
                    locale === loc && 'font-semibold bg-primary-100'
                  )}
                >
                  {localeNames[loc]}
                </button>
              )}
            </Menu.Item>
          ))}
        </Menu.Items>
      </Transition>
    </Menu>
  );
}
