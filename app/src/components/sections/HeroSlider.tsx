'use client';

import { useEffect, useState } from 'react';
import { AppImage as Image } from '@/components/ui/AppImage';

const SLIDE_INTERVAL_MS = 6000;
const FADE_MS = 1000;

export type HeroSlide = {
  src: string;
  /** Tailwind object-position klase: mobilno + md: desktop. */
  positionClassName: string;
};

type HeroSliderProps = {
  slides: HeroSlide[];
  alt: string;
};

export function HeroSlider({ slides, alt }: HeroSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [readyCount, setReadyCount] = useState(1);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    // Ostale slike učitaj postupno nakon prve (LCP).
    if (readyCount >= slides.length) return;
    const timeoutId = window.setTimeout(() => {
      setReadyCount((count) => Math.min(count + 1, slides.length));
    }, 400);
    return () => window.clearTimeout(timeoutId);
  }, [readyCount, slides.length]);

  useEffect(() => {
    if (reduceMotion || slides.length < 2) return;
    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [reduceMotion, slides.length]);

  return (
    <div className="absolute inset-0">
      {slides.map((slide, index) => {
        const isActive = index === activeIndex;
        const shouldRender = index < readyCount || isActive;

        if (!shouldRender) return null;

        return (
          <Image
            key={slide.src}
            src={slide.src}
            alt={isActive ? alt : ''}
            fill
            preload={index === 0}
            loading={index === 0 ? undefined : 'eager'}
            quality={90}
            sizes="100vw"
            unoptimized
            aria-hidden={!isActive}
            className={`object-cover transition-opacity ease-in-out ${slide.positionClassName}`}
            style={{
              opacity: isActive ? 1 : 0,
              transitionDuration: `${FADE_MS}ms`,
            }}
          />
        );
      })}
    </div>
  );
}
