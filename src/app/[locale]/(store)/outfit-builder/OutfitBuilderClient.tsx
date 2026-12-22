'use client';

import { useState, useCallback, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import {
  OCCASIONS,
  STYLES,
  GENDERS,
  type OutfitGender,
} from '@/lib/outfit';
import {
  OUTFIT_PREVIEW_STORAGE_KEY,
  readOutfitPreviewPreference,
} from '@/lib/outfit-preview';
import { formatPrice, cn } from '@/lib/utils';
import { addToCart } from '@/lib/cart';
import PhotoTurntable from '@/components/viewer/PhotoTurntable';
import OutfitPreview from '@/components/outfit/OutfitPreview';

interface OutfitVariant {
  id: string;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  stock: number;
}

interface OutfitItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  image?: string;
  images?: string[];
  outfitSlot: string;
  colorHex: string;
  variant?: OutfitVariant;
}

interface OutfitSuggestion {
  id: string;
  items: OutfitItem[];
  harmonyScore: number;
  totalPrice: number;
  matchScore: number;
}

interface OutfitBuilderClientProps {
  locale: string;
  previewEnabled?: boolean;
}

const COLOR_PREFS = [
  { id: 'black', hex: '#000000' },
  { id: 'white', hex: '#FFFFFF' },
  { id: 'navy', hex: '#1E3A5F' },
  { id: 'brown', hex: '#8B4513' },
  { id: 'gray', hex: '#808080' },
];

export default function OutfitBuilderClient({
  locale,
  previewEnabled = true,
}: OutfitBuilderClientProps) {
  const t = useTranslations('outfit');
  const tCommon = useTranslations('common');

  const [gender, setGender] = useState<OutfitGender>('women');
  const [occasions, setOccasions] = useState<string[]>(['casual']);
  const [styles, setStyles] = useState<string[]>(['classic']);
  const [preferredColors, setPreferredColors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [outfits, setOutfits] = useState<OutfitSuggestion[]>([]);
  const [catalog, setCatalog] = useState<OutfitItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [openPiece, setOpenPiece] = useState<OutfitItem | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);
  const tViewer = useTranslations('viewer');

  useEffect(() => {
    if (!previewEnabled) {
      setShowPreview(false);
      return;
    }
    setShowPreview(readOutfitPreviewPreference(window.localStorage.getItem(OUTFIT_PREVIEW_STORAGE_KEY)));
  }, [previewEnabled]);

  const togglePreview = () => {
    setShowPreview((prev) => {
      const next = !prev;
      window.localStorage.setItem(OUTFIT_PREVIEW_STORAGE_KEY, next ? '1' : '0');
      return next;
    });
  };

  const toggle = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const lookTotal = (items: OutfitItem[]) =>
    items.reduce((sum, item) => sum + Number(item.price), 0);

  const suggest = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/outfit/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          gender,
          occasions,
          styles,
          preferredColors,
          limit: 6,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setOutfits(data.outfits || []);
      setCatalog(data.catalog || []);
      if (!data.outfits?.length) {
        setError(t('noOutfits'));
      }
    } catch {
      setError(t('error'));
    } finally {
      setLoading(false);
    }
  }, [gender, occasions, styles, preferredColors, locale, t]);

  const replacePiece = (outfitId: string, item: OutfitItem) => {
    const alternatives = catalog.filter(
      (c) => c.outfitSlot === item.outfitSlot && c.id !== item.id && (c.variant?.stock ?? 0) > 0,
    );
    if (!alternatives.length) return;
    const next = alternatives[0];
    setOutfits((prev) =>
      prev.map((outfit) => {
        if (outfit.id !== outfitId) return outfit;
        const items = outfit.items.map((piece) => (piece.id === item.id ? next : piece));
        return { ...outfit, items, totalPrice: lookTotal(items) };
      }),
    );
  };

  const addLook = (outfit: OutfitSuggestion) => {
    let added = 0;
    for (const item of outfit.items) {
      if (!item.variant?.id || item.variant.stock <= 0) continue;
      addToCart({
        variantId: item.variant.id,
        productId: item.id,
        productSlug: item.slug,
        name: item.name,
        price: Number(item.price),
        image: item.image ?? '',
        size: item.variant.size ?? undefined,
        color: item.variant.color ?? undefined,
        colorHex: item.variant.colorHex ?? undefined,
        maxStock: item.variant.stock,
      });
      added += 1;
    }
    if (added) setAddedId(outfit.id);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-[34px]">
      <header className="text-center space-y-[13px] px-[8px]">
        <p className="text-sm uppercase tracking-[0.2em] text-primary-500">{tCommon('storeName')}</p>
        <h1 className="font-display text-[34px] md:text-[55px] leading-tight">{t('title')}</h1>
        <p className="text-primary-600 max-w-2xl mx-auto text-[16px] md:text-[21px]">{t('subtitle')}</p>
        <p className="text-sm text-primary-500">{t('suggestedNote')}</p>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-[34px] items-start">
        <aside className="bg-primary-50 border border-primary-200 rounded-xl p-[21px] space-y-[21px]">
          <motion.div className="space-y-[13px]" layout>
            <h2 className="font-medium text-[21px]">{t('gender')}</h2>
            <div className="flex flex-wrap gap-[8px]">
              {GENDERS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={cn(
                    'min-h-[44px] px-[13px] rounded-lg border transition-colors duration-[250ms]',
                    gender === g
                      ? 'bg-black text-white border-black'
                      : 'border-primary-300 hover:border-black'
                  )}
                >
                  {t(`genders.${g}`)}
                </button>
              ))}
            </div>
          </motion.div>

          <motion.div className="space-y-[13px]" layout>
            <h2 className="font-medium text-[21px]">{t('occasion')}</h2>
            <div className="flex flex-wrap gap-[8px]">
              {OCCASIONS.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => toggle(occasions, o, setOccasions)}
                  className={cn(
                    'min-h-[44px] px-[13px] rounded-lg border transition-colors duration-[250ms]',
                    occasions.includes(o)
                      ? 'bg-black text-white border-black'
                      : 'border-primary-300 hover:border-black'
                  )}
                >
                  {t(`occasions.${o}`)}
                </button>
              ))}
            </div>
          </motion.div>

          <motion.div className="space-y-[13px]" layout>
            <h2 className="font-medium text-[21px]">{t('style')}</h2>
            <div className="flex flex-wrap gap-[8px]">
              {STYLES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggle(styles, s, setStyles)}
                  className={cn(
                    'min-h-[44px] px-[13px] rounded-lg border transition-colors duration-[250ms]',
                    styles.includes(s)
                      ? 'bg-black text-white border-black'
                      : 'border-primary-300 hover:border-black'
                  )}
                >
                  {t(`styles.${s}`)}
                </button>
              ))}
            </div>
          </motion.div>

          <motion.div className="space-y-[13px]" layout>
            <h2 className="font-medium text-[21px]">{t('colors')}</h2>
            <div className="flex flex-wrap gap-[13px]">
              {COLOR_PREFS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.id}
                  onClick={() => toggle(preferredColors, c.hex, setPreferredColors)}
                  className={cn(
                    'w-[44px] h-[44px] rounded-full border-2 transition-transform duration-[250ms]',
                    preferredColors.includes(c.hex)
                      ? 'border-black scale-110'
                      : 'border-primary-300 hover:border-primary-500'
                  )}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </motion.div>

          <button
            type="button"
            onClick={suggest}
            disabled={loading}
            className="w-full min-h-[44px] py-[13px] bg-black text-white rounded-lg font-medium hover:bg-primary-800 disabled:opacity-50 transition-colors duration-[250ms]"
          >
            {loading ? tCommon('loading') : t('build')}
          </button>
        </aside>

        <section className="space-y-[21px]">
          {error && (
            <p className="text-primary-600 bg-primary-100 border border-primary-200 rounded-lg p-[13px]">
              {error}
            </p>
          )}

          {outfits.length === 0 && !loading && !error && (
            <p className="text-primary-500 text-center py-[55px]">{t('hint')}</p>
          )}

          {previewEnabled && outfits.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-[13px]">
              <p className="text-sm text-primary-600">{t('previewOptional')}</p>
              <button
                type="button"
                onClick={togglePreview}
                className="min-h-[44px] rounded-lg border border-primary-300 px-[13px] text-sm hover:border-black"
                data-testid="outfit-preview-toggle"
                aria-pressed={showPreview}
              >
                {showPreview ? t('previewHide') : t('previewShow')}
              </button>
            </div>
          )}

          <motion.div className="space-y-[21px]" layout>
            {outfits.map((outfit, index) => (
              <motion.article
                key={outfit.id}
                initial={{ opacity: 0, y: 13 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="border border-primary-200 rounded-xl p-[21px] bg-white"
              >
                {previewEnabled && showPreview && (
                  <OutfitPreview items={outfit.items} locale={locale} />
                )}
                <div className="flex flex-wrap items-center justify-between gap-[13px] mb-[21px]">
                  <div>
                    <h3 className="font-display text-[21px]">
                      {t('look')} #{index + 1}
                    </h3>
                    <p className="text-sm text-primary-500">
                      {t('harmony')}: {Math.round(outfit.harmonyScore * 100)}% ·{' '}
                      {t('match')}: {Math.round(outfit.matchScore * 100)}%
                    </p>
                  </div>
                  <p className="text-[21px] font-semibold">{formatPrice(lookTotal(outfit.items), locale)}</p>
                </div>

                {openPiece && outfit.items.some((item) => item.id === openPiece.id) && (
                  <div className="mb-[21px] rounded-xl border border-gray-200 p-[13px]">
                    <div className="mb-[8px] flex items-center justify-between gap-[8px]">
                      <p className="font-medium">{openPiece.name}</p>
                      <button
                        type="button"
                        className="min-h-[44px] rounded-lg border border-gray-300 px-[13px] text-sm"
                        onClick={() => setOpenPiece(null)}
                      >
                        {tViewer('close')}
                      </button>
                    </div>
                    <PhotoTurntable
                      productName={openPiece.name}
                      images={(openPiece.images?.length
                        ? openPiece.images
                        : openPiece.image
                          ? [openPiece.image]
                          : []
                      ).map((url) => ({ url, alt: openPiece.name }))}
                    />
                  </div>
                )}

                <ul className="grid grid-cols-2 md:grid-cols-3 gap-[13px]">
                  {outfit.items.map((item) => (
                    <li key={`${outfit.id}-${item.id}`} className="group space-y-[8px]">
                      <button
                        type="button"
                        onClick={() => setOpenPiece(item)}
                        className="min-h-[44px] w-full rounded-lg border border-gray-300 px-[8px] text-xs hover:border-black"
                      >
                        {tViewer('viewAngles')}
                      </button>
                      <Link
                        href={`/${locale}/products/${item.slug}`}
                        className="block border border-primary-100 rounded-lg overflow-hidden hover:border-black transition-colors duration-[250ms]"
                      >
                        <div className="relative aspect-[3/4] bg-primary-50">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover"
                              sizes="200px"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-primary-400">
                              —
                            </div>
                          )}
                          <span
                            className="absolute bottom-[8px] end-[8px] w-[21px] h-[21px] rounded-full border border-primary-300 shadow-sm"
                            style={{ backgroundColor: item.colorHex }}
                          />
                        </div>
                        <div className="p-[13px] space-y-[8px]">
                          <p className="text-xs uppercase text-primary-500">{t(`slots.${item.outfitSlot}`)}</p>
                          <p className="text-sm font-medium line-clamp-2">{item.name}</p>
                          <p className="text-sm text-primary-600">{formatPrice(Number(item.price), locale)}</p>
                          <p className="text-xs text-primary-500">
                            {(item.variant?.stock ?? 0) > 0 ? tCommon('inStock') : tCommon('outOfStock')}
                          </p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={() => replacePiece(outfit.id, item)}
                        className="min-h-[44px] w-full rounded-lg border border-gray-300 px-[8px] text-xs hover:border-black"
                      >
                        {t('replace')}
                      </button>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => addLook(outfit)}
                  className="mt-[21px] w-full min-h-[44px] rounded-lg bg-black py-3 text-white"
                >
                  {addedId === outfit.id ? t('addedLook') : t('addLook')}
                </button>
              </motion.article>
            ))}
          </motion.div>
        </section>
      </div>
    </div>
  );
}
