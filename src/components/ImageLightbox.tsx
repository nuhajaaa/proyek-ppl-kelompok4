'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { parsePortfolioMedia } from '@/lib/media';

interface ImageLightboxProps {
  src: string | null;
  alt: string;
  onClose: () => void;
}

export function ImageLightbox({ src, alt, onClose }: ImageLightboxProps) {
  const isOpen = Boolean(src);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !src || typeof document === 'undefined') {
    return null;
  }

  const media = parsePortfolioMedia(src);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau ${alt}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="modal-backdrop-enter fixed inset-0 z-[70] bg-on-surface/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 select-none"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup pratinjau media"
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white border border-white/25 inline-flex items-center justify-center transition-colors"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          close
        </span>
      </button>

      {media.kind === 'video' ? (
        <video
          key={media.src}
          src={media.src}
          controls
          autoPlay
          playsInline
          onClick={(e) => e.stopPropagation()}
          className="modal-card-enter max-h-[88dvh] max-w-[92vw] w-auto h-auto rounded-lg shadow-2xl bg-black"
        />
      ) : media.kind === 'youtube' || media.kind === 'vimeo' || media.kind === 'gdrive' ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className="modal-card-enter w-[92vw] max-w-5xl aspect-video rounded-lg overflow-hidden shadow-2xl bg-black"
        >
          <iframe
            key={media.embedUrl}
            src={media.embedUrl}
            title={alt}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="modal-card-enter max-h-[88dvh] max-w-[92vw] w-auto h-auto object-contain rounded-lg shadow-2xl"
        />
      )}
    </div>,
    document.body
  );
}
