'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

interface CountdownTimerProps {
  /** Target date/time for countdown */
  targetDate: Date | string;
  /** Label to show above countdown */
  label?: string;
  /** Callback when countdown reaches zero */
  onComplete?: () => void;
  /** Visual variant */
  variant?: 'default' | 'compact' | 'minimal';
  className?: string;
}

/**
 * CountdownTimer - Animated countdown for sales/deals
 * 
 * Features:
 * - Days, hours, minutes, seconds display
 * - Animated number changes
 * - Completion callback
 * - Multiple visual variants
 * 
 * @example
 * ```tsx
 * <CountdownTimer
 *   targetDate={new Date('2024-12-31')}
 *   label="Deal ends in"
 *   variant="default"
 * />
 * ```
 */
export default function CountdownTimer({
  targetDate,
  label,
  onComplete,
  variant = 'default',
  className,
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = (): TimeLeft | null => {
      const target = typeof targetDate === 'string' ? new Date(targetDate) : targetDate;
      const difference = target.getTime() - new Date().getTime();

      if (difference <= 0) {
        return null;
      }

      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    };

    const timer = setInterval(() => {
      const remaining = calculateTimeLeft();
      
      if (!remaining) {
        setIsComplete(true);
        clearInterval(timer);
        onComplete?.();
      } else {
        setTimeLeft(remaining);
      }
    }, 1000);

    setTimeLeft(calculateTimeLeft());

    return () => clearInterval(timer);
  }, [targetDate, onComplete]);

  if (isComplete || !timeLeft) {
    return null;
  }

  const timeUnits = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hours', value: timeLeft.hours },
    { label: 'Min', value: timeLeft.minutes },
    { label: 'Sec', value: timeLeft.seconds },
  ];

  if (variant === 'minimal') {
    return (
      <div className={cn('inline-flex items-center gap-1 font-mono', className)}>
        {label && <span className="text-primary-500 mr-2">{label}</span>}
        <span>
          {String(timeLeft.hours).padStart(2, '0')}:
          {String(timeLeft.minutes).padStart(2, '0')}:
          {String(timeLeft.seconds).padStart(2, '0')}
        </span>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {label && <span className="text-sm text-primary-500">{label}</span>}
        <div className="flex items-center gap-1">
          {timeUnits.map((unit, i) => (
            <div key={unit.label} className="flex items-center">
              <span className="font-mono font-bold">
                {String(unit.value).padStart(2, '0')}
              </span>
              {i < timeUnits.length - 1 && <span className="mx-0.5">:</span>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('text-center', className)}>
      {label && (
        <p className="text-sm text-primary-500 uppercase tracking-wider mb-4">
          {label}
        </p>
      )}
      <div className="flex justify-center gap-2 md:gap-4">
        {timeUnits.map((unit) => (
          <div
            key={unit.label}
            className="flex flex-col items-center bg-black text-white rounded-lg px-3 py-2 md:px-4 md:py-3 min-w-[60px] md:min-w-[80px]"
          >
            <motion.span
              key={unit.value}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl md:text-4xl font-bold font-mono"
            >
              {String(unit.value).padStart(2, '0')}
            </motion.span>
            <span className="text-xs text-primary-400 uppercase tracking-wider">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * DealOfTheDay - Promotional section with countdown
 */
interface DealOfTheDayProps {
  product: {
    name: string;
    image: string;
    price: number;
    originalPrice: number;
    slug: string;
  };
  endsAt: Date | string;
  locale: string;
}

export function DealOfTheDay({ product, endsAt, locale }: DealOfTheDayProps) {
  const discount = Math.round((1 - product.price / product.originalPrice) * 100);

  return (
    <section className="py-12 md:py-16 bg-primary-900 text-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <span className="inline-block px-3 py-1 bg-red-500 text-white text-sm font-medium rounded-full mb-4">
            🔥 Deal of the Day
          </span>
          <CountdownTimer
            targetDate={endsAt}
            label="Ends in"
          />
        </div>

        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-8">
          <div className="w-full md:w-1/2">
            <div className="relative aspect-square rounded-xl overflow-hidden bg-white/10">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 px-3 py-1 bg-red-500 text-white text-lg font-bold rounded">
                -{discount}%
              </div>
            </div>
          </div>

          <div className="w-full md:w-1/2 text-center md:text-left">
            <h3 className="text-2xl md:text-3xl font-display mb-4">{product.name}</h3>
            <div className="flex items-center justify-center md:justify-start gap-4 mb-6">
              <span className="text-3xl md:text-4xl font-bold">${product.price}</span>
              <span className="text-xl text-white/50 line-through">${product.originalPrice}</span>
            </div>
            <a
              href={`/${locale}/products/${product.slug}`}
              className="inline-block btn bg-white text-black hover:bg-primary-100 text-lg"
            >
              Shop Now
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
