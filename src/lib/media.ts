export type ParsedPortfolioMedia =
  | { kind: 'empty'; src: '' }
  | { kind: 'image'; src: string }
  | { kind: 'video'; src: string }
  | {
      kind: 'youtube';
      src: string;
      id: string;
      thumbnailUrl: string;
      fallbackThumbnailUrl: string;
      embedUrl: string;
      previewEmbedUrl: string;
    }
  | {
      kind: 'vimeo';
      src: string;
      id: string;
      embedUrl: string;
      previewEmbedUrl: string;
    }
  | {
      kind: 'gdrive';
      src: string;
      id: string;
      thumbnailUrl: string;
      embedUrl: string;
    };

const DIRECT_VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|ogv|ogg)(?:$|[?#])/i;

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  }
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) return vParam;

    const parts = url.pathname.split('/').filter(Boolean);
    if (
      parts.length >= 2 &&
      (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') &&
      /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])
    ) {
      return parts[1];
    }
  }
  return null;
}

function extractVimeoId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = url.pathname.match(/\/(?:video\/)?(\d{5,15})(?:\/|$)/);
    return match ? match[1] : null;
  }
  return null;
}

function extractGoogleDriveId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (host !== 'drive.google.com') return null;

  const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (fileMatch) return fileMatch[1];

  const idParam = url.searchParams.get('id');
  if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;

  return null;
}

export function parsePortfolioMedia(rawUrl?: string | null): ParsedPortfolioMedia {
  const src = (rawUrl ?? '').trim();
  if (!src) return { kind: 'empty', src: '' };

  if (/^data:video\//i.test(src) || DIRECT_VIDEO_EXT_REGEX.test(src)) {
    return { kind: 'video', src };
  }

  try {
    const parsed = new URL(src);

    const ytId = extractYouTubeId(parsed);
    if (ytId) {
      return {
        kind: 'youtube',
        src,
        id: ytId,
        thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg`,
        fallbackThumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        embedUrl: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`,
        previewEmbedUrl: `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`,
      };
    }

    const vimeoId = extractVimeoId(parsed);
    if (vimeoId) {
      return {
        kind: 'vimeo',
        src,
        id: vimeoId,
        embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
        previewEmbedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      };
    }

    const driveId = extractGoogleDriveId(parsed);
    if (driveId) {
      return {
        kind: 'gdrive',
        src,
        id: driveId,
        thumbnailUrl: `https://drive.google.com/thumbnail?id=${driveId}&sz=w1000`,
        embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      };
    }
  } catch {
    // Relative path or non-URL string — treat as image if not matching video extension
  }

  return { kind: 'image', src };
}

export function isVideoPortfolioMedia(rawUrl?: string | null): boolean {
  const kind = parsePortfolioMedia(rawUrl).kind;
  return kind === 'video' || kind === 'youtube' || kind === 'vimeo' || kind === 'gdrive';
}
