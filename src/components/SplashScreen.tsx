'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Exact alpha-gap horizontal clip slices for the 8 calligraphic letters
 * of `public/images/anindita-splash-logo.png` (1600 x 339 transparent PNG):
 * a · n · i · n · d · i · t · a
 */
const LOGO_LETTERS: {
  char: string;
  clipPath: string;
  originX: string;
  delayMs: number;
}[] = [
  { char: 'a', clipPath: 'inset(0 78.56% 0 0%)', originX: '10.7%', delayMs: 110 },
  { char: 'n', clipPath: 'inset(0 64.34% 0 21.44%)', originX: '28.2%', delayMs: 175 },
  { char: 'i', clipPath: 'inset(0 58.28% 0 35.66%)', originX: '38.8%', delayMs: 240 },
  { char: 'n', clipPath: 'inset(0 43.69% 0 41.72%)', originX: '49.1%', delayMs: 305 },
  { char: 'd', clipPath: 'inset(0 29.19% 0 56.31%)', originX: '63.4%', delayMs: 370 },
  { char: 'i', clipPath: 'inset(0 23.50% 0 70.81%)', originX: '73.9%', delayMs: 435 },
  { char: 't', clipPath: 'inset(0 14.38% 0 76.50%)', originX: '81.0%', delayMs: 500 },
  { char: 'a', clipPath: 'inset(0 0% 0 85.63%)', originX: '93.1%', delayMs: 565 },
];

const LOADING_DURATION_MS = 5000;
const EXIT_CURTAIN_MS = 680;
const NAV_SAFETY_TIMEOUT_MS = 12000;

function normalizePath(path: string | null | undefined): string {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

export function SplashScreen() {
  const pathname = usePathname();
  const normalizedPathname = normalizePath(pathname);

  const [phase, setPhase] = useState<'active' | 'exiting' | 'done'>('active');
  const [runId, setRunId] = useState(1);
  const [progress, setProgress] = useState(0);

  const lastPathnameRef = useRef<string>(normalizedPathname);
  const pendingTargetRef = useRef<string | null>(null);
  const timerFinishedRef = useRef<boolean>(false);
  const exitStartedRef = useRef<boolean>(false);

  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearAllTimers = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (doneTimerRef.current) {
      clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
    if (navSafetyTimerRef.current) {
      clearTimeout(navSafetyTimerRef.current);
      navSafetyTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const triggerExit = useCallback(() => {
    if (exitStartedRef.current) return;
    exitStartedRef.current = true;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (navSafetyTimerRef.current) {
      clearTimeout(navSafetyTimerRef.current);
      navSafetyTimerRef.current = null;
    }

    setProgress(100);
    setPhase('exiting');

    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }

    if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
    doneTimerRef.current = setTimeout(() => {
      setPhase('done');
    }, EXIT_CURTAIN_MS);
  }, []);

  const startLoadingCycle = useCallback(
    (nextPath: string, awaitingNavigation: boolean) => {
      clearAllTimers();

      const cleanTarget = normalizePath(nextPath);
      exitStartedRef.current = false;
      timerFinishedRef.current = false;
      pendingTargetRef.current = awaitingNavigation ? cleanTarget : null;

      setProgress(0);
      setPhase('active');
      setRunId((prev) => prev + 1);

      if (typeof document !== 'undefined') {
        document.body.style.overflow = 'hidden';
      }

      const startTime = performance.now();
      const updateProgress = (now: number) => {
        const elapsed = now - startTime;
        const ratio = Math.min(1, elapsed / LOADING_DURATION_MS);
        const pct = Math.round(ratio * 100);
        // Hold at 99% only if the server is still resolving a slow route transition
        setProgress(pendingTargetRef.current !== null && pct >= 100 ? 99 : pct);

        if (elapsed < LOADING_DURATION_MS && !exitStartedRef.current) {
          rafRef.current = requestAnimationFrame(updateProgress);
        }
      };
      rafRef.current = requestAnimationFrame(updateProgress);

      holdTimerRef.current = setTimeout(() => {
        timerFinishedRef.current = true;
        if (pendingTargetRef.current === null) {
          triggerExit();
        }
      }, LOADING_DURATION_MS);

      if (awaitingNavigation) {
        navSafetyTimerRef.current = setTimeout(() => {
          pendingTargetRef.current = null;
          if (timerFinishedRef.current) {
            triggerExit();
          }
        }, NAV_SAFETY_TIMEOUT_MS);
      }
    },
    [clearAllTimers, triggerExit]
  );

  // Initial 5-second loading screen on first visit / hard reload
  useEffect(() => {
    startLoadingCycle(lastPathnameRef.current, false);

    return () => {
      clearAllTimers();
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, [clearAllTimers, startLoadingCycle]);

  // Trigger immediately on clicking any link to another tab/route
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      if (target.hasAttribute('download')) return;
      if (target.target && target.target !== '_self') return;

      const rawHref = target.getAttribute('href') || '';
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('tel:') ||
        rawHref.startsWith('javascript:')
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(target.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;

      const targetPath = normalizePath(url.pathname);
      if (targetPath === lastPathnameRef.current) return;

      startLoadingCycle(targetPath, true);
    };

    document.addEventListener('click', onDocumentClick, true);
    return () => {
      document.removeEventListener('click', onDocumentClick, true);
    };
  }, [startLoadingCycle]);

  // Sync when Next.js completes route transition (including Back/Forward & programmatic push)
  useEffect(() => {
    if (normalizedPathname === lastPathnameRef.current) return;

    lastPathnameRef.current = normalizedPathname;

    if (pendingTargetRef.current !== null) {
      // Navigation triggered by click has now settled on the new route
      pendingTargetRef.current = null;
      if (timerFinishedRef.current) {
        triggerExit();
      }
      return;
    }

    // Navigation came from browser Back/Forward or router.push()
    startLoadingCycle(normalizedPathname, false);
  }, [normalizedPathname, startLoadingCycle, triggerExit]);

  if (phase === 'done') {
    return null;
  }

  const isExiting = phase === 'exiting';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="ANINDITA Creative Studio"
      aria-hidden={isExiting}
      className={`splash-backdrop bg-white fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden px-6 select-none ${
        isExiting ? 'splash-backdrop-exit' : ''
      }`}
    >
      {/* Expanding Luminous Halo Ring Behind Logo */}
      <div
        key={`ring-${runId}`}
        aria-hidden="true"
        className="splash-ring pointer-events-none absolute w-56 h-56 sm:w-80 sm:h-80 rounded-full border border-primary/20"
      />

      {/* Central Animated Logo Stage */}
      <div
        key={`stage-${runId}`}
        className={`relative z-10 flex flex-col items-center gap-6 sm:gap-7 w-full max-w-[300px] sm:max-w-[440px] md:max-w-[520px] ${
          isExiting ? 'splash-stage-exit' : ''
        }`}
      >
        {/* 8-Letter Staggered 3D Calligraphic Wordmark + True Alpha-Masked Liquid Sheen */}
        <div
          style={{ perspective: '1000px' }}
          className="splash-wordmark-glow relative w-full aspect-[1600/339]"
          aria-label="ANINDITA Creative Studio"
        >
          {LOGO_LETTERS.map((letter, idx) => (
            <img
              key={`${letter.char}-${idx}`}
              src="/images/anindita-splash-logo.png"
              alt={idx === 0 ? 'ANINDITA' : ''}
              aria-hidden={idx === 0 ? undefined : true}
              draggable={false}
              style={{
                clipPath: letter.clipPath,
                WebkitClipPath: letter.clipPath,
                transformOrigin: `${letter.originX} 68%`,
                animationDelay: `${letter.delayMs}ms`,
              }}
              className="splash-letter absolute inset-0 w-full h-full object-contain pointer-events-none"
            />
          ))}

          {/* Diagonal Metallic Light Sweep Masked Strictly to the Logo Letterforms */}
          <div
            aria-hidden="true"
            className="splash-logo-sheen pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="splash-logo-sheen-bar absolute inset-y-[-25%] left-0 w-[44%]" />
          </div>
        </div>

        {/* 5-Second Hairline Progress Beam + Film-Studio Signature */}
        <div className="flex flex-col items-center gap-3.5 w-full max-w-[230px] sm:max-w-[270px]">
          <div className="splash-beam relative w-full h-[2.5px] rounded-full bg-primary-container overflow-hidden">
            <div
              style={{
                transform: `scaleX(${progress / 100})`,
                transformOrigin: 'left center',
              }}
              className="absolute inset-0 rounded-full bg-gradient-to-r from-primary via-[#3B82F6] to-primary will-change-transform"
            />
          </div>

          <span className="splash-tagline font-label text-[11px] sm:text-[12px] font-medium uppercase text-on-surface-variant/85 pl-[0.28em]">
            CREATIVE STUDIO
          </span>
        </div>
      </div>

      {/* Subtle Bottom Horizon Edge Shadow During Curtain Lift */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent"
      />
    </div>
  );
}
