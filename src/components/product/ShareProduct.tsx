'use client';

import { useEffect, useState } from 'react';
import { Menu, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { 
  ShareIcon, 
  LinkIcon, 
  CheckIcon 
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

/**
 * Props for ShareProduct component
 */
interface ShareProductProps {
  /** Product URL to share */
  url: string;
  /** Product title for share text */
  title: string;
  /** Optional product image for rich sharing */
  image?: string;
  className?: string;
}

/**
 * ShareProduct - Social sharing dropdown for products
 * 
 * Features:
 * - WhatsApp sharing (popular in MENA region)
 * - Copy link functionality
 * - Native share on supported devices
 * 
 * @example
 * ```tsx
 * <ShareProduct 
 *   url="https://abolila.com/products/shirt"
 *   title="Classic White Shirt"
 * />
 * ```
 */
export default function ShareProduct({ url, title, image, className }: ShareProductProps) {
  const [copied, setCopied] = useState(false);
  const [fullUrl, setFullUrl] = useState(url);

  useEffect(() => {
    setFullUrl(`${window.location.origin}${url}`);
  }, [url]);

  const shareText = `Check out ${title} at AboLila!`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleWhatsAppShare = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${fullUrl}`)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: fullUrl,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Share failed:', err);
        }
      }
    }
  };

  const hasNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <Menu as="div" className={cn('relative', className)}>
      <Menu.Button className="p-2 hover:bg-primary-100 rounded-lg transition-colors flex items-center gap-2">
        <ShareIcon className="w-5 h-5" />
        <span className="hidden sm:inline text-sm">Share</span>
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
        <Menu.Items className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-primary-100 overflow-hidden z-20">
          {/* WhatsApp */}
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={handleWhatsAppShare}
                className={cn(
                  'w-full px-4 py-3 text-left flex items-center gap-3 transition-colors',
                  active && 'bg-primary-50'
                )}
              >
                <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                <span>WhatsApp</span>
              </button>
            )}
          </Menu.Item>

          {/* Copy Link */}
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={handleCopyLink}
                className={cn(
                  'w-full px-4 py-3 text-left flex items-center gap-3 transition-colors',
                  active && 'bg-primary-50'
                )}
              >
                {copied ? (
                  <>
                    <CheckIcon className="w-5 h-5 text-green-500" />
                    <span className="text-green-600">Copied!</span>
                  </>
                ) : (
                  <>
                    <LinkIcon className="w-5 h-5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            )}
          </Menu.Item>

          {/* Native Share (if supported) */}
          {hasNativeShare && (
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={handleNativeShare}
                  className={cn(
                    'w-full px-4 py-3 text-left flex items-center gap-3 transition-colors',
                    active && 'bg-primary-50'
                  )}
                >
                  <ShareIcon className="w-5 h-5" />
                  <span>More options...</span>
                </button>
              )}
            </Menu.Item>
          )}
        </Menu.Items>
      </Transition>
    </Menu>
  );
}
