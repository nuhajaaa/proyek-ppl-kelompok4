'use client';

import type { CatalogGroup } from '@/types/studio';

interface CatalogGroupSwitchProps {
  value: CatalogGroup;
  onChange: (next: CatalogGroup) => void;
  jasaCount?: number;
  bundlingCount?: number;
  sewaCount?: number;
  labels?: {
    jasa?: string;
    bundling?: string;
    'sewa-alat'?: string;
  };
  variant?: 'hero' | 'card';
  ariaLabel?: string;
  className?: string;
}

const GROUP_OPTIONS: {
  key: CatalogGroup;
  label: string;
  icon: string;
}[] = [
  { key: 'jasa', label: 'Layanan Jasa', icon: 'design_services' },
  { key: 'bundling', label: 'Paket Bundling', icon: 'inventory_2' },
  { key: 'sewa-alat', label: 'Sewa Alat', icon: 'photo_camera' },
];

/**
 * Tactile 3-segment sliding switcher separating "Layanan Jasa", "Paket Bundling", and "Sewa Alat".
 * Stacks icon cleanly above full label on narrow mobile screens (< sm) so all 3 names stay crisp
 * with zero truncation, and expands into a sleek single-row pill on sm+ desktop screens.
 */
export function CatalogGroupSwitch({
  value,
  onChange,
  jasaCount: _jasaCount,
  bundlingCount: _bundlingCount,
  sewaCount: _sewaCount,
  labels,
  variant = 'hero',
  ariaLabel = 'Pilih Layanan Jasa, Paket Bundling, atau Sewa Alat',
  className = '',
}: CatalogGroupSwitchProps) {
  const isHero = variant === 'hero';
  const activeIndex = Math.max(
    0,
    GROUP_OPTIONS.findIndex((opt) => opt.key === value)
  );

  const trackRadius = isHero ? 'rounded-2xl sm:rounded-full' : 'rounded-xl';
  const pillRadius = isHero ? 'rounded-xl sm:rounded-full' : 'rounded-lg';
  const trackPadding = isHero ? 'p-1.5' : 'p-1';
  const indicatorInset = isHero ? 'inset-1.5' : 'inset-1';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`relative grid grid-cols-3 ${trackPadding} ${trackRadius} border select-none ${
        isHero
          ? 'w-full max-w-[440px] sm:max-w-[600px] bg-surface/95 backdrop-blur-md border-outline-variant/90 shadow-[0_14px_34px_-18px_rgba(0,83,219,0.34)]'
          : 'w-full bg-surface border-outline-variant/90 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.18)]'
      } ${className}`}
    >
      {/* Smooth 60fps GPU-sliding cobalt indicator pill */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute ${indicatorInset} grid grid-cols-3`}
      >
        <span
          style={{
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
          }}
          className={`h-full w-full ${pillRadius} bg-primary shadow-[0_8px_20px_-6px_rgba(0,83,219,0.58)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform`}
        />
      </div>

      {GROUP_OPTIONS.map((opt) => {
        const isActive = opt.key === value;
        const resolvedLabel = labels?.[opt.key]?.trim() || opt.label;

        return (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.key)}
            className={`relative z-10 ${pillRadius} ${
              isHero
                ? 'min-h-[54px] sm:min-h-[48px] px-1.5 sm:px-4 py-2'
                : 'min-h-[52px] sm:min-h-[44px] px-1.5 sm:px-3 py-1.5 sm:py-2'
            } flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 font-headline transition-colors duration-250 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
              isActive ? 'text-on-primary' : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            <span className="relative inline-flex items-center justify-center shrink-0">
              <span
                className={`material-symbols-outlined ${
                  isHero ? 'text-[18px] sm:text-[19px]' : 'text-[18px]'
                } transition-transform duration-300 ${isActive ? 'scale-105' : ''}`}
                aria-hidden="true"
              >
                {opt.icon}
              </span>
            </span>

            <span className="text-[11px] leading-tight sm:text-[13px] md:text-label-lg whitespace-nowrap">
              {resolvedLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
