'use client';

import { useState, useCallback } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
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
import { ChevronLeftIcon, ChevronRightIcon, MagnifyingGlassPlusIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

interface ImageGalleryProps {
  images: { url: string; alt?: string | null }[];
  productName: string;
}

export default function ImageGallery({ images, productName }: ImageGalleryProps) {
  const [thumbsSwiper, setThumbsSwiper] = useState<SwiperType | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState<Record<number, boolean>>({});

  const handleImageLoad = useCallback((index: number) => {
    setImagesLoaded(prev => ({ ...prev, [index]: true }));
  }, []);

  if (images.length === 0) {
    return (
      <div className="aspect-[3/4] bg-primary-100 rounded-xl flex items-center justify-center">
        <span className="text-primary-400">No image available</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Image */}
      <div className="relative group">
        <Swiper
          spaceBetween={0}
          navigation={{
            prevEl: '.gallery-prev',
            nextEl: '.gallery-next',
          }}
          thumbs={{ swiper: thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null }}
          modules={[FreeMode, Navigation, Thumbs]}
          onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
          className="aspect-[3/4] rounded-xl overflow-hidden bg-primary-50"
        >
          {images.map((image, index) => (
            <SwiperSlide key={index}>
              <div 
                className="relative w-full h-full cursor-zoom-in"
                onClick={() => setLightboxOpen(true)}
              >
                {!imagesLoaded[index] && (
                  <div className="absolute inset-0 skeleton" />
                )}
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
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button className="gallery-prev absolute left-2 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white disabled:opacity-30">
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <button className="gallery-next absolute right-2 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white disabled:opacity-30">
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Zoom Hint */}
        <div className="absolute bottom-4 right-4 z-10 p-2 bg-white/90 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex items-center gap-2 text-sm">
          <MagnifyingGlassPlusIcon className="w-4 h-4" />
          Click to zoom
        </div>
      </div>

      {/* Thumbnails */}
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

      {/* Lightbox */}
      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={activeIndex}
        slides={images.map(img => ({ src: img.url, alt: img.alt || productName }))}
        plugins={[Zoom]}
        zoom={{
          maxZoomPixelRatio: 3,
          zoomInMultiplier: 2,
        }}
        styles={{
          container: { backgroundColor: 'rgba(0, 0, 0, 0.9)' },
        }}
      />
    </div>
  );
}
