'use client';

import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'auto_awesome',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(!src);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-gutter-sm bg-gradient-to-br from-surface-container-high via-surface-container to-surface text-primary p-gutter-lg text-center ${className}`}
      >
        <span className="material-symbols-outlined text-display-md" aria-hidden="true">
          {fallbackIcon}
        </span>
        <span className="font-label text-label-md text-on-primary-container uppercase tracking-wide max-w-xs">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
