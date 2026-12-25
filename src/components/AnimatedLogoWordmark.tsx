'use client';

import { useState } from 'react';

/**
 * Exact alpha-gap horizontal clip slices for the 8 calligraphic letters
 * of the ANINDITA wordmark (1600 x 339 transparent PNG):
 * a · n · i · n · d · i · t · a
 */
const HEADER_LOGO_LETTERS: {
  char: string;
  clipPath: string;
  originX: string;
  delayMs: number;
}[] = [
  { char: 'a', clipPath: 'inset(0 78.56% 0 0%)', originX: '10.7%', delayMs: 0 },
  { char: 'n', clipPath: 'inset(0 64.34% 0 21.44%)', originX: '28.2%', delayMs: 110 },
  { char: 'i', clipPath: 'inset(0 58.28% 0 35.66%)', originX: '38.8%', delayMs: 220 },
  { char: 'n', clipPath: 'inset(0 43.69% 0 41.72%)', originX: '49.1%', delayMs: 330 },
  { char: 'd', clipPath: 'inset(0 29.19% 0 56.31%)', originX: '63.4%', delayMs: 440 },
  { char: 'i', clipPath: 'inset(0 23.50% 0 70.81%)', originX: '73.9%', delayMs: 550 },
  { char: 't', clipPath: 'inset(0 14.38% 0 76.50%)', originX: '81.0%', delayMs: 660 },
  { char: 'a', clipPath: 'inset(0 0% 0 85.63%)', originX: '93.1%', delayMs: 770 },
];

interface AnimatedLogoWordmarkProps {
  src: string;
  alt: string;
  height: number;
}

export function AnimatedLogoWordmark({ src, alt, height }: AnimatedLogoWordmarkProps) {
  const [canSliceWordmark, setCanSliceWordmark] = useState(true);

  return (
    <span
      style={{ perspective: '600px' }}
      className="relative inline-flex items-center overflow-visible select-none"
    >
      {/* Hidden intrinsic sizer so container matches exact logo height & aspect ratio with zero CLS */}
      <img
        src={src}
        alt={canSliceWordmark ? '' : alt}
        aria-hidden={canSliceWordmark ? true : undefined}
        draggable={false}
        style={{ height: `${height}px` }}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            const ratio = img.naturalWidth / img.naturalHeight;
            // Wordmark aspect ratio is ~4.72; gracefully fall back if admin uploads a square emblem
            setCanSliceWordmark(ratio >= 3.0);
          }
        }}
        className={`max-h-7 sm:max-h-12 w-auto object-contain ${
          canSliceWordmark ? 'opacity-0 pointer-events-none' : ''
        }`}
      />

      {/* 8 Sequential Looping Calligraphic Letter Layers (a -> n -> i -> n -> d -> i -> t -> a) */}
      {canSliceWordmark && (
        <span
          aria-label={alt}
          role="img"
          className="absolute inset-0 pointer-events-none overflow-visible"
        >
          {HEADER_LOGO_LETTERS.map((letter, idx) => (
            <img
              key={`${letter.char}-${idx}`}
              src={src}
              alt=""
              aria-hidden="true"
              draggable={false}
              style={{
                clipPath: letter.clipPath,
                WebkitClipPath: letter.clipPath,
                transformOrigin: `${letter.originX} 68%`,
                animationDelay: `${letter.delayMs}ms`,
              }}
              className="header-logo-letter absolute inset-0 w-full h-full object-contain pointer-events-none"
            />
          ))}
        </span>
      )}
    </span>
  );
}
