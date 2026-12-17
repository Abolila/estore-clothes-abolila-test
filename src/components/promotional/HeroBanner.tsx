'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, EffectFade } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/effect-fade';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Banner slide configuration
 */
interface BannerSlide {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  image: string;
  cta?: {
    text: string;
    href: string;
  };
  secondaryCta?: {
    text: string;
    href: string;
  };
  align?: 'left' | 'center' | 'right';
  theme?: 'light' | 'dark';
}

interface HeroBannerProps {
  slides: BannerSlide[];
  /** Auto-rotate interval in ms */
  autoplayDelay?: number;
  /** Banner height */
  height?: 'full' | 'large' | 'medium';
  locale: string;
}

/**
 * HeroBanner - Full-width promotional banner slider
 * 
 * Features:
 * - Auto-rotating slides
 * - Fade transitions
 * - CTA buttons
 * - Responsive design
 * 
 * @example
 * ```tsx
 * <HeroBanner
 *   slides={[
 *     { id: '1', title: 'Summer Sale', image: '/banner1.jpg', cta: { text: 'Shop Now', href: '/sale' } }
 *   ]}
 *   locale="en"
 * />
 * ```
 */
export default function HeroBanner({
  slides,
  autoplayDelay = 5000,
  height = 'large',
  locale,
}: HeroBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const heightClasses = {
    full: 'h-screen',
    large: 'h-[70vh] min-h-[500px]',
    medium: 'h-[50vh] min-h-[400px]',
  };

  if (slides.length === 0) return null;

  return (
    <section className={cn('relative overflow-hidden', heightClasses[height])}>
      <Swiper
        modules={[Autoplay, Pagination, EffectFade]}
        effect="fade"
        autoplay={{ delay: autoplayDelay, disableOnInteraction: false }}
        pagination={{
          clickable: true,
          bulletClass: 'swiper-pagination-bullet !w-2 !h-2 !bg-white/50 !opacity-100',
          bulletActiveClass: '!bg-white !w-6 !rounded-full',
        }}
        onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
        className="h-full"
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={slide.id}>
            <div className="relative h-full">
              {/* Background Image */}
              <Image
                src={slide.image}
                alt={slide.title}
                fill
                priority={index === 0}
                className="object-cover"
              />
              
              {/* Overlay */}
              <div className={cn(
                'absolute inset-0',
                slide.theme === 'light' 
                  ? 'bg-white/30' 
                  : 'bg-gradient-to-r from-black/70 via-black/40 to-transparent'
              )} />

              {/* Content */}
              <div className="relative h-full flex items-center">
                <div className={cn(
                  'container mx-auto px-4',
                  slide.align === 'center' && 'text-center',
                  slide.align === 'right' && 'text-right'
                )}>
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={activeIndex === index ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className={cn(
                      'max-w-xl',
                      slide.align === 'center' && 'mx-auto',
                      slide.align === 'right' && 'ml-auto'
                    )}
                  >
                    {slide.subtitle && (
                      <p className={cn(
                        'text-sm uppercase tracking-widest mb-4',
                        slide.theme === 'light' ? 'text-black/70' : 'text-white/70'
                      )}>
                        {slide.subtitle}
                      </p>
                    )}
                    
                    <h2 className={cn(
                      'font-display text-4xl md:text-6xl lg:text-7xl mb-6',
                      slide.theme === 'light' ? 'text-black' : 'text-white'
                    )}>
                      {slide.title}
                    </h2>

                    {slide.description && (
                      <p className={cn(
                        'text-lg md:text-xl mb-8',
                        slide.theme === 'light' ? 'text-black/70' : 'text-white/80'
                      )}>
                        {slide.description}
                      </p>
                    )}

                    <div className={cn(
                      'flex gap-4',
                      slide.align === 'center' && 'justify-center',
                      slide.align === 'right' && 'justify-end'
                    )}>
                      {slide.cta && (
                        <Link
                          href={`/${locale}${slide.cta.href}`}
                          className={cn(
                            'btn text-lg',
                            slide.theme === 'light'
                              ? 'bg-black text-white hover:bg-primary-800'
                              : 'bg-white text-black hover:bg-primary-100'
                          )}
                        >
                          {slide.cta.text}
                        </Link>
                      )}
                      {slide.secondaryCta && (
                        <Link
                          href={`/${locale}${slide.secondaryCta.href}`}
                          className={cn(
                            'btn',
                            slide.theme === 'light'
                              ? 'border border-black text-black hover:bg-black hover:text-white'
                              : 'border border-white text-white hover:bg-white hover:text-black'
                          )}
                        >
                          {slide.secondaryCta.text}
                        </Link>
                      )}
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
