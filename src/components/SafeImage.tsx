'use client';

import { useEffect, useState } from 'react';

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
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(!src);
    setLoaded(false);
  }, [src]);

  if (failed || !src) {
    const isCompact = fallbackLabel === '';
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-high via-surface-container to-surface text-primary text-center ${
          isCompact ? 'p-0' : 'gap-gutter-sm p-gutter-lg'
        } ${className}`}
      >
        <span
          className={`material-symbols-outlined ${
            isCompact ? 'text-title-md' : 'text-display-md animate-auto-float-subtle'
          }`}
          aria-hidden="true"
        >
          {fallbackIcon}
        </span>
        {!isCompact && (
          <span className="font-label text-label-md text-on-primary-container uppercase tracking-wide max-w-xs">
            {fallbackLabel || alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${className} transition-opacity duration-500 ease-out ${
        loaded ? 'opacity-100' : 'opacity-95'
      }`}
    />
  );
}
