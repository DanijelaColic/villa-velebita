import type { HeroSlide } from '@/components/sections/HeroSlider';

/** Ljetni hero ostaje na disku (`exterior-08.jpg`), privremeno isključen iz prikaza. */
export const WINTER_HERO_SLIDES: HeroSlide[] = [
  {
    src: '/images/hero/01-vila-velebita-pod-snijegom.webp',
    positionClassName: 'object-[70%_center] md:object-center',
  },
  {
    src: '/images/hero/02-jacuzzi-kamin.webp',
    positionClassName: 'object-[center_55%] md:object-[center_55%]',
  },
  {
    src: '/images/hero/03-vila-zimska-panorama.webp',
    positionClassName: 'object-[80%_40%] md:object-[75%_center]',
  },
  {
    src: '/images/hero/04-snjezna-cesta-bez-natpisa.webp',
    positionClassName: 'object-[55%_60%] md:object-center',
  },
];
