"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { pickSlideAlt, type HomepageSlide } from "@/config/homepage-slides";

const AUTOPLAY_MS = 6000;

export default function HomeHeroSlides({
  slides,
  locale,
  title,
  subtitle,
  ctaLabel,
  shopHref,
}: {
  slides: HomepageSlide[];
  locale: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  shopHref: string;
}) {
  const t = useTranslations("home");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = slides.length;
  const active = slides[index] ?? slides[0];

  const goTo = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);
  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (!active) return null;

  return (
    <section
      className="relative isolate min-h-[62vh] overflow-hidden bg-neutral-900 text-white md:min-h-[78vh]"
      aria-roledescription="carousel"
      aria-label={t("slidesLabel")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchStartX.current;
        const end = event.changedTouches[0]?.clientX;
        touchStartX.current = null;
        if (start == null || end == null) return;
        const delta = end - start;
        if (Math.abs(delta) < 40) return;
        const rtl = locale === "ar" || locale === "he";
        if (rtl ? delta > 0 : delta < 0) goNext();
        else goPrev();
      }}
    >
      <div className="absolute inset-0" aria-hidden="true">
        {slides.map((slide, slideIndex) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={slide.id}
            src={slide.src}
            alt=""
            data-homepage-slide={slide.id}
            data-active={slideIndex === index ? "true" : "false"}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              slide.focus === "center" ? "object-center" : "object-top"
            } ${slideIndex === index ? "opacity-100" : "opacity-0"}`}
          />
        ))}
      </div>
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/10"
        aria-hidden="true"
      />
      <div className="container-store relative flex min-h-[62vh] items-end pb-16 pt-16 md:min-h-[78vh] md:items-center md:pb-0">
        <div className="max-w-sm rounded-2xl bg-white p-5 text-black shadow-lg md:p-6">
          <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700 md:text-base">{subtitle}</p>
          <Link
            href={shopHref}
            className="btn-touch mt-4 inline-flex rounded-md bg-black px-5 py-2.5 text-sm font-semibold uppercase tracking-wide text-white hover:bg-neutral-800"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>

      {count > 1 ? (
        <>
          <p className="sr-only" aria-live="polite">
            {pickSlideAlt(locale, active.alt)}
          </p>
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex items-center justify-between px-4 md:bottom-6 md:px-8">
            <button
              type="button"
              onClick={goPrev}
              className="btn-touch pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-black shadow hover:bg-white"
              aria-label={t("previousSlide")}
            >
              <span aria-hidden="true" className="text-lg leading-none rtl:rotate-180">
                ‹
              </span>
            </button>
            <div className="pointer-events-auto flex items-center gap-2" role="tablist" aria-label={t("slidesLabel")}>
              {slides.map((slide, slideIndex) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={slideIndex === index}
                  aria-label={t("goToSlide", { number: slideIndex + 1 })}
                  onClick={() => goTo(slideIndex)}
                  className={`h-2.5 rounded-full transition-all ${
                    slideIndex === index ? "w-6 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={goNext}
              className="btn-touch pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-black shadow hover:bg-white"
              aria-label={t("nextSlide")}
            >
              <span aria-hidden="true" className="text-lg leading-none rtl:rotate-180">
                ›
              </span>
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
