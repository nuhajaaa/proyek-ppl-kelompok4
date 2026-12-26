'use client';

import { useEffect, useState } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { parsePortfolioMedia } from '@/lib/media';

interface PortfolioMediaProps {
  src: string;
  alt: string;
  mode?: 'card' | 'preview';
  kenBurnsDelayMs?: number;
  className?: string;
}

/**
 * Renders either a photo or a video (direct MP4/WebM/MOV upload, YouTube, Vimeo, or Google Drive)
 * cleanly inside portfolio cards and preview boxes without overlaid text badges.
 */
export function PortfolioMedia({
  src,
  alt,
  mode = 'card',
  kenBurnsDelayMs = 0,
  className = 'w-full h-full',
}: PortfolioMediaProps) {
  const media = parsePortfolioMedia(src);
  const [videoFailed, setVideoFailed] = useState(false);
  const [ytThumbFallback, setYtThumbFallback] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
    setYtThumbFallback(false);
  }, [src]);

  // Direct uploaded or external MP4 / WebM / MOV video
  if (media.kind === 'video') {
    if (videoFailed) {
      return (
        <div
          role="img"
          aria-label={alt}
          className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-high via-surface-container to-surface text-primary/70 ${className}`}
        >
          <span className="material-symbols-outlined text-display-md" aria-hidden="true">
            videocam
          </span>
        </div>
      );
    }

    if (mode === 'preview') {
      return (
        <video
          key={media.src}
          src={media.src}
          controls
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className={`w-full h-full object-contain bg-black ${className}`}
        />
      );
    }

    return (
      <div className={`relative w-full h-full overflow-hidden bg-black ${className}`}>
        <video
          key={media.src}
          src={media.src}
          muted
          loop
          autoPlay
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/20 transition-colors duration-300"
        >
          <span className="w-12 h-12 rounded-full bg-on-surface/65 text-white border border-white/30 backdrop-blur-sm inline-flex items-center justify-center opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 shadow-lg">
            <span className="material-symbols-outlined text-[26px] ml-0.5">play_arrow</span>
          </span>
        </span>
      </div>
    );
  }

  // YouTube Video Link
  if (media.kind === 'youtube') {
    if (mode === 'preview') {
      return (
        <iframe
          key={media.previewEmbedUrl}
          src={media.previewEmbedUrl}
          title={alt}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className={`w-full h-full border-0 bg-black ${className}`}
        />
      );
    }

    return (
      <div className={`relative w-full h-full overflow-hidden bg-black ${className}`}>
        <img
          src={ytThumbFallback ? media.fallbackThumbnailUrl : media.thumbnailUrl}
          alt={alt}
          onError={() => {
            if (!ytThumbFallback) setYtThumbFallback(true);
          }}
          className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 group-hover:bg-black/30 transition-colors duration-300"
        >
          <span className="w-12 h-12 rounded-full bg-on-surface/75 text-white border border-white/35 backdrop-blur-sm inline-flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
            <span className="material-symbols-outlined text-[26px] ml-0.5">play_arrow</span>
          </span>
        </span>
      </div>
    );
  }

  // Vimeo Video Link
  if (media.kind === 'vimeo') {
    if (mode === 'preview') {
      return (
        <iframe
          key={media.previewEmbedUrl}
          src={media.previewEmbedUrl}
          title={alt}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          className={`w-full h-full border-0 bg-black ${className}`}
        />
      );
    }

    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0053DB] flex items-center justify-center ${className}`}
      >
        <span
          aria-hidden="true"
          className="w-12 h-12 rounded-full bg-white/20 text-white border border-white/40 backdrop-blur-sm inline-flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110"
        >
          <span className="material-symbols-outlined text-[26px] ml-0.5">play_arrow</span>
        </span>
      </div>
    );
  }

  // Google Drive Video Link
  if (media.kind === 'gdrive') {
    if (mode === 'preview') {
      return (
        <iframe
          key={media.embedUrl}
          src={media.embedUrl}
          title={alt}
          allow="autoplay; fullscreen"
          allowFullScreen
          className={`w-full h-full border-0 bg-black ${className}`}
        />
      );
    }

    return (
      <div className={`relative w-full h-full overflow-hidden bg-surface-container-high ${className}`}>
        <SafeImage
          src={media.thumbnailUrl}
          alt={alt}
          className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
          fallbackIcon="smart_display"
          fallbackLabel=""
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 group-hover:bg-black/30 transition-colors duration-300"
        >
          <span className="w-12 h-12 rounded-full bg-on-surface/75 text-white border border-white/35 backdrop-blur-sm inline-flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
            <span className="material-symbols-outlined text-[26px] ml-0.5">play_arrow</span>
          </span>
        </span>
      </div>
    );
  }

  // Standard Photo (with optional Ken Burns animation on cards)
  if (mode === 'card') {
    return (
      <div
        className={`w-full h-full animate-auto-ken-burns-card ${className}`}
        style={kenBurnsDelayMs ? { animationDelay: `${kenBurnsDelayMs}ms` } : undefined}
      >
        <SafeImage
          src={media.src}
          alt={alt}
          className="w-full h-full object-cover"
          fallbackIcon="perm_media"
        />
      </div>
    );
  }

  return (
    <SafeImage
      src={media.src}
      alt={alt}
      className={`w-full h-full object-cover ${className}`}
      fallbackIcon="perm_media"
    />
  );
}
