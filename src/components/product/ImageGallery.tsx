'use client';

import { useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import Lightbox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode, Thumbs, Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/free-mode';
import 'swiper/css/navigation';
import 'swiper/css/thumbs';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

interface ImageGalleryProps {
  images: { url: string; alt?: string | null }[];
  productName: string;
  zoomInLabel?: string;
  zoomOutLabel?: string;
  clickToZoomLabel?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 3;
const STEP = 0.25;

export default function ImageGallery({
  images,
  productName,
  zoomInLabel = 'Zoom in',
  zoomOutLabel = 'Zoom out',
  clickToZoomLabel = 'Click to zoom',
}: ImageGalleryProps) {
  const [thumbsSwiper, setThumbsSwiper] = useState<SwiperType | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState<Record<number, boolean>>({});
  const [scale, setScale] = useState(1);
  const mainRef = useRef<HTMLDivElement>(null);

  const handleImageLoad = useCallback((index: number) => {
    setImagesLoaded((prev) => ({ ...prev, [index]: true }));
  }, []);

  const resetScale = useCallback(() => setScale(1), []);

  const zoomIn = useCallback(() => {
    setScale((s) => Math.min(MAX_SCALE, Math.round((s + STEP) * 100) / 100));
  }, []);

  const zoomOut = useCallback(() => {
    setScale((s) => Math.max(MIN_SCALE, Math.round((s - STEP) * 100) / 100));
  }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setScale((s) => Math.min(MAX_SCALE, s + STEP));
    } else {
      setScale((s) => Math.max(MIN_SCALE, s - STEP));
    }
  }, []);

  if (images.length === 0) {
    return (
      <div className="aspect-[3/4] bg-primary-100 rounded-xl flex items-center justify-center">
        <span className="text-primary-400">No image available</span>
      </div>
    );
  }

  return (
    <div className="space-y-[13px]">
      <div className="relative group" ref={mainRef}>
        <Swiper
          spaceBetween={0}
          navigation={{
            prevEl: '.gallery-prev',
            nextEl: '.gallery-next',
          }}
          thumbs={{ swiper: thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null }}
          modules={[FreeMode, Navigation, Thumbs]}
          onSlideChange={(swiper) => {
            setActiveIndex(swiper.activeIndex);
            resetScale();
          }}
          className="aspect-[3/4] rounded-xl overflow-hidden bg-primary-50"
        >
          {images.map((image, index) => (
            <SwiperSlide key={index}>
              <div
                className="relative w-full h-full cursor-zoom-in overflow-hidden"
                onWheel={index === activeIndex ? onWheel : undefined}
                onDoubleClick={() => setLightboxOpen(true)}
                onClick={() => {
                  if (scale === 1) setLightboxOpen(true);
                }}
              >
                {!imagesLoaded[index] && <div className="absolute inset-0 skeleton" />}
                <motion.div
                  className="relative w-full h-full"
                  animate={{ scale: index === activeIndex ? scale : 1 }}
                  transition={{ duration: 0.25 }}
                >
                  <Image
                    src={image.url}
                    alt={image.alt || `${productName} - Image ${index + 1}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className={cn(
                      'object-cover transition-opacity duration-300',
                      imagesLoaded[index] ? 'opacity-100' : 'opacity-0'
                    )}
                    priority={index === 0}
                    onLoad={() => handleImageLoad(index)}
                    draggable={false}
                  />
                </motion.div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        <div className="absolute top-[13px] end-[13px] z-10 flex flex-col gap-[8px]">
          <button
            type="button"
            onClick={zoomIn}
            disabled={scale >= MAX_SCALE}
            className="p-[8px] min-w-[44px] min-h-[44px] bg-white/95 rounded-lg shadow-lg border border-primary-200 hover:bg-white disabled:opacity-40 transition-colors"
            aria-label={zoomInLabel}
          >
            <MagnifyingGlassPlusIcon className="w-5 h-5 mx-auto" />
          </button>
          <button
            type="button"
            onClick={zoomOut}
            disabled={scale <= MIN_SCALE}
            className="p-[8px] min-w-[44px] min-h-[44px] bg-white/95 rounded-lg shadow-lg border border-primary-200 hover:bg-white disabled:opacity-40 transition-colors"
            aria-label={zoomOutLabel}
          >
            <MagnifyingGlassMinusIcon className="w-5 h-5 mx-auto" />
          </button>
        </div>

        {images.length > 1 && (
          <>
            <button className="gallery-prev absolute left-[8px] top-1/2 -translate-y-1/2 z-10 p-[8px] min-h-[44px] min-w-[44px] bg-white/90 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white disabled:opacity-30">
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <button className="gallery-next absolute right-[8px] top-1/2 -translate-y-1/2 z-10 p-[8px] min-h-[44px] min-w-[44px] bg-white/90 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white disabled:opacity-30">
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </>
        )}

        <div className="absolute bottom-[13px] start-[13px] z-10 px-[13px] py-[8px] bg-white/90 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex items-center gap-[8px] text-sm">
          <MagnifyingGlassPlusIcon className="w-4 h-4" />
          {clickToZoomLabel}
        </div>
      </div>

      {images.length > 1 && (
        <Swiper
          onSwiper={setThumbsSwiper}
          spaceBetween={8}
          slidesPerView="auto"
          freeMode
          watchSlidesProgress
          modules={[FreeMode, Thumbs]}
          className="thumbnail-swiper"
        >
          {images.map((image, index) => (
            <SwiperSlide key={index} className="!w-16 !h-16 md:!w-20 md:!h-20">
              <button
                type="button"
                className={cn(
                  'w-full h-full rounded-lg overflow-hidden border-2 transition-colors',
                  activeIndex === index
                    ? 'border-black'
                    : 'border-transparent hover:border-primary-300'
                )}
              >
                <Image
                  src={image.url}
                  alt={`Thumbnail ${index + 1}`}
                  width={80}
                  height={80}
                  className="w-full h-full object-cover"
                />
              </button>
            </SwiperSlide>
          ))}
        </Swiper>
      )}

      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={activeIndex}
        slides={images.map((img) => ({ src: img.url, alt: img.alt || productName }))}
        plugins={[Zoom]}
        zoom={{
          maxZoomPixelRatio: 4,
          zoomInMultiplier: 2,
          scrollToZoom: true,
        }}
        styles={{
          container: { backgroundColor: 'rgba(0, 0, 0, 0.92)' },
        }}
      />
    </div>
  );
}