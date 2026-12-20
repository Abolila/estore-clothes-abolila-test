'use client';

import { Fragment, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';
import { addToCart } from '@/lib/cart';
import { formatPrice, cn } from '@/lib/utils';

interface QuickViewProduct {
  id: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  translations: { name: string; description?: string | null }[];
  images: { url: string; alt?: string | null }[];
  variants: {
    id?: string;
    size?: string | null;
    color?: string | null;
    colorHex?: string | null;
    stock: number;
  }[];
}

interface QuickViewModalProps {
  open: boolean;
  onClose: () => void;
  product: QuickViewProduct;
  locale: string;
}

export default function QuickViewModal({ open, onClose, product, locale }: QuickViewModalProps) {
  const t = useTranslations('product');
  const tCommon = useTranslations('common');
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const name = product.translations?.[0]?.name || 'Product';
  const image = product.images?.[0]?.url;
  const sizes = Array.from(new Set(product.variants.map((v) => v.size).filter(Boolean))) as string[];
  const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);
  const isOutOfStock = totalStock === 0;

  useEffect(() => {
    if (!open) {
      setSelectedSize(null);
      setAdded(false);
    }
  }, [open]);

  const handleAdd = () => {
    if (sizes.length && !selectedSize) return;
    const variant =
      product.variants.find((v) => v.size === selectedSize && v.stock > 0) ||
      product.variants.find((v) => v.stock > 0);
    if (!variant?.id) return;
    addToCart({
      variantId: variant.id,
      productId: product.id,
      productSlug: product.slug,
      name,
      price: product.price,
      image: image ?? '',
      size: selectedSize ?? variant.size ?? undefined,
      color: variant.color ?? undefined,
      colorHex: variant.colorHex ?? undefined,
      maxStock: variant.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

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

        <div className="fixed inset-0 overflow-y-auto p-4">
          <div className="flex min-h-full items-center justify-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-3xl bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="flex justify-end p-3 border-b">
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-2 hover:bg-primary-100 rounded-lg"
                    aria-label={tCommon('close')}
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid md:grid-cols-2 gap-phi-4 p-phi-4 md:p-phi-5">
                  <div className="relative aspect-[3/4] bg-primary-100 rounded-lg overflow-hidden">
                    {image && (
                      <Image src={image} alt={name} fill className="object-cover" sizes="50vw" />
                    )}
                  </div>
                  <div className="space-y-phi-3">
                    <Dialog.Title className="font-display text-2xl">{name}</Dialog.Title>
                    <p className="text-xl font-semibold">{formatPrice(product.price, locale)}</p>
                    {product.translations[0]?.description && (
                      <p className="text-sm text-primary-600 line-clamp-4">
                        {product.translations[0].description}
                      </p>
                    )}
                    {sizes.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-2">{t('selectSize')}</p>
                        <div className="flex flex-wrap gap-2">
                          {sizes.map((size) => {
                            const stock = product.variants
                              .filter((v) => v.size === size)
                              .reduce((s, v) => s + v.stock, 0);
                            const disabled = stock === 0;
                            return (
                              <button
                                key={size}
                                type="button"
                                disabled={disabled}
                                onClick={() => setSelectedSize(size)}
                                className={cn(
                                  'min-w-[40px] h-10 px-3 border rounded-lg text-sm',
                                  selectedSize === size && 'bg-black text-white border-black',
                                  disabled && 'opacity-40 line-through'
                                )}
                              >
                                {size}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    <div className="flex flex-col gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleAdd}
                        disabled={isOutOfStock || (sizes.length > 0 && !selectedSize)}
                        className={cn(
                          'flex items-center justify-center gap-2 py-3 rounded-lg font-medium',
                          added ? 'bg-gray-900 text-white' : 'bg-black text-white hover:bg-primary-800',
                          (isOutOfStock || (sizes.length > 0 && !selectedSize)) &&
                            'opacity-50 cursor-not-allowed'
                        )}
                      >
                        <ShoppingBagIcon className="w-5 h-5" />
                        {added ? tCommon('addToCart') + ' ✓' : tCommon('addToCart')}
                      </button>
                      <Link
                        href={`/${locale}/products/${product.slug}`}
                        onClick={onClose}
                        className="text-center text-sm underline underline-offset-4"
                      >
                        {tCommon('viewProduct')}
                      </Link>
                    </div>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}