'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';

/* ========================================================================== */
/* SHARED HELPER: Wait cleanly if initial 5s SplashScreen is still active     */
/* Ensures above-the-fold reveals & counters play right as curtain lifts      */
/* ========================================================================== */

function isSplashActive(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.splash === 'active';
}

/* ========================================================================== */
/* 1. GLOBAL CURSOR SPOTLIGHT ENGINE (Zero extra visible DOM elements)        */
/* Updates --mx / --my on any .studio-spotlight card across Web & Admin       */
/* ========================================================================== */

export function StudioMotionEngine() {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return;
    }

    let rafId = 0;
    let lastX = -999;
    let lastY = -999;
    let activeCard: HTMLElement | null = null;

    const updateSpotlight = () => {
      rafId = 0;
      if (!activeCard) return;
      const rect = activeCard.getBoundingClientRect();
      activeCard.style.setProperty('--mx', `${Math.round(lastX - rect.left)}px`);
      activeCard.style.setProperty('--my', `${Math.round(lastY - rect.top)}px`);
    };

    const onPointerMove = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      const target = e.target instanceof Element ? e.target.closest('.studio-spotlight') : null;
      activeCard = target instanceof HTMLElement ? target : null;
      if (activeCard && !rafId) {
        rafId = requestAnimationFrame(updateSpotlight);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return null;
}

/* ========================================================================== */
/* 2. STRUCTURED GPU-ONLY SCROLL-REVEAL WRAPPER (Zero blur repaint jank)      */
/* ========================================================================== */

export type RevealVariant =
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'zoom-in'
  | 'curtain'
  | 'fade';

interface RevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  once?: boolean;
}

const HIDDEN_TRANSFORM: Record<RevealVariant, string> = {
  'fade-up': 'translate3d(0, 20px, 0)',
  'fade-down': 'translate3d(0, -16px, 0)',
  'fade-left': 'translate3d(24px, 0, 0)',
  'fade-right': 'translate3d(-24px, 0, 0)',
  'zoom-in': 'scale(0.96) translate3d(0, 12px, 0)',
  curtain: 'scale(1.03) translate3d(0, 14px, 0)',
  fade: 'translate3d(0, 0, 0)',
};

export function Reveal({
  children,
  variant = 'fade-up',
  delay = 0,
  duration = 620,
  className = '',
  once = true,
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setVisible(true);
      return;
    }

    let pendingAboveFold = false;

    const triggerReveal = () => {
      if (isSplashActive()) {
        pendingAboveFold = true;
        return;
      }
      setVisible(true);
    };

    const onSplashReady = () => {
      if (pendingAboveFold) {
        pendingAboveFold = false;
        setVisible(true);
      }
    };

    window.addEventListener('anindita-splash-ready', onSplashReady);

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) {
      triggerReveal();
      if (once) {
        return () => window.removeEventListener('anindita-splash-ready', onSplashReady);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggerReveal();
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -28px 0px' }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      window.removeEventListener('anindita-splash-ready', onSplashReady);
    };
  }, [once]);

  const isCurtain = variant === 'curtain';
  const style: CSSProperties = {
    opacity: visible ? 1 : 0,
    transform: visible ? 'translate3d(0, 0, 0) scale(1)' : HIDDEN_TRANSFORM[variant],
    clipPath: isCurtain
      ? visible
        ? 'inset(0% 0% 0% 0% round 12px)'
        : 'inset(8% 0% 8% 0% round 12px)'
      : undefined,
    transitionProperty: isCurtain ? 'opacity, transform, clip-path' : 'opacity, transform',
    transitionDuration: `${duration}ms`,
    transitionDelay: `${Math.min(delay, 360)}ms`,
    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
    willChange: visible ? 'auto' : 'opacity, transform',
  };

  return (
    <div ref={ref} style={style} className={className}>
      {children}
    </div>
  );
}

/* ========================================================================== */
/* 3. ZERO-RERENDER DAMPED GPU SCROLL PARALLAX (60/120fps silky scroll)       */
/* ========================================================================== */

interface ScrollParallaxProps {
  children: ReactNode;
  speed?: number;
  className?: string;
}

export function ScrollParallax({
  children,
  speed = 0.12,
  className = '',
}: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    let currentY = 0;
    let targetY = 0;

    const computeTarget = () => {
      const rect = el.getBoundingClientRect();
      // Skip off-screen work to keep scroll butter-smooth
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) {
        return false;
      }
      const centerDelta = rect.top + rect.height / 2 - window.innerHeight / 2;
      targetY = Math.max(-40, Math.min(40, centerDelta * speed));
      return true;
    };

    const tick = () => {
      rafId = 0;
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.08) {
        currentY = targetY;
      } else {
        currentY += diff * 0.18;
        rafId = requestAnimationFrame(tick);
      }
      el.style.transform = `translate3d(0, ${currentY.toFixed(2)}px, 0) scale(1.07)`;
    };

    const schedule = () => {
      if (computeTarget() && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Snap immediately on first paint
    if (computeTarget()) {
      currentY = targetY;
      el.style.transform = `translate3d(0, ${currentY.toFixed(2)}px, 0) scale(1.07)`;
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: 'translate3d(0, 0, 0) scale(1.07)',
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
}

/* ========================================================================== */
/* 4. LAYERED SNAP-FREE 3D TILT SHOWCASE FRAME (Calm float + smooth hover)    */
/* ========================================================================== */

interface ShowcaseFrameProps {
  children: ReactNode;
  className?: string;
  phaseDelayMs?: number;
}

export function ShowcaseFrame({
  children,
  className = '',
  phaseDelayMs = 0,
}: ShowcaseFrameProps) {
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const [hovering, setHovering] = useState(false);

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const node = tiltRef.current;
    if (!node) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = (-y * 5.2).toFixed(2);
    const ry = (x * 6).toFixed(2);
    node.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.015, 1.015, 1)`;
  }

  function handleMouseEnter() {
    setHovering(true);
  }

  function handleMouseLeave() {
    setHovering(false);
    if (tiltRef.current) {
      tiltRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: '1100px' }}
      className="relative group"
    >
      {/* Outer layer handles calm ambient drift; inner layer handles smooth hover tilt (zero snap) */}
      <div
        style={{ animationDelay: `${phaseDelayMs}ms` }}
        className="animate-auto-float-subtle"
      >
        <div
          ref={tiltRef}
          style={{
            transition: hovering
              ? 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 360ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
          className={`media-frame media-auto-sheen rounded-md overflow-hidden border border-outline-variant bg-surface-container group-hover:border-primary/70 ${
            hovering
              ? 'shadow-[0_24px_48px_-22px_rgba(0,83,219,0.34)]'
              : 'shadow-[0_14px_30px_-20px_rgba(15,23,42,0.18)]'
          } ${className}`}
        >
          <div
            className="w-full h-full animate-auto-ken-burns-card"
            style={{ animationDelay: `${phaseDelayMs}ms` }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 5. SPLASH-SYNCED SMOOTH COUNTER FOR METRICS, KPI & CURRENCY                */
/* ========================================================================== */

interface AnimatedCounterProps {
  value: string | number;
  currency?: boolean;
  className?: string;
  duration?: number;
}

export function AnimatedCounter({
  value,
  currency = false,
  className = '',
  duration = 880,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const rawString = String(value);

  const [display, setDisplay] = useState<string>(() => {
    if (currency && typeof value === 'number') {
      return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
    }
    return rawString;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const formatTarget = (n: number, decimals: number, prefix: string, suffix: string) => {
      if (currency) {
        return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
      }
      const formatted =
        decimals > 0 ? n.toFixed(decimals) : Math.round(n).toLocaleString('id-ID');
      return `${prefix}${formatted}${suffix}`;
    };

    let targetNum = 0;
    let decimals = 0;
    let prefix = '';
    let suffix = '';

    if (currency && typeof value === 'number') {
      targetNum = value;
    } else if (typeof value === 'number') {
      targetNum = value;
    } else {
      const match = rawString.match(/^([^\d-]*)(\d+(?:[.,]\d+)?)(.*)$/);
      if (!match) {
        setDisplay(rawString);
        return;
      }
      prefix = match[1] ?? '';
      const numPart = match[2] ?? '0';
      suffix = match[3] ?? '';
      if (numPart.includes('.') && numPart.split('.')[1].length <= 2) {
        decimals = numPart.split('.')[1].length;
        targetNum = parseFloat(numPart);
      } else {
        targetNum = parseFloat(numPart.replace(/\./g, '').replace(',', '.'));
      }
      if (!Number.isFinite(targetNum)) {
        setDisplay(rawString);
        return;
      }
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(formatTarget(targetNum, decimals, prefix, suffix));
      return;
    }

    let rafId = 0;
    let started = false;
    let pendingSplash = false;

    const runAnimation = () => {
      if (started) return;
      if (isSplashActive()) {
        pendingSplash = true;
        return;
      }
      started = true;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3.5);
        const current = targetNum * eased;
        setDisplay(formatTarget(current, decimals, prefix, suffix));
        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDisplay(
            currency ? `Rp ${Math.round(targetNum).toLocaleString('id-ID')}` : rawString
          );
        }
      };

      rafId = requestAnimationFrame(tick);
    };

    const onSplashReady = () => {
      if (pendingSplash) {
        pendingSplash = false;
        runAnimation();
      }
    };

    window.addEventListener('anindita-splash-ready', onSplashReady);

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      runAnimation();
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('anindita-splash-ready', onSplashReady);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafId);
      window.removeEventListener('anindita-splash-ready', onSplashReady);
    };
  }, [value, rawString, currency, duration]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}

/* ========================================================================== */
/* 6. CONTINUOUS MARQUEE FOR EXISTING TOOLS STRIP (PURE EXISTING TEXT)        */
/* ========================================================================== */

interface ToolsMarqueeProps {
  tools: string[];
}

export function ToolsMarquee({ tools }: ToolsMarqueeProps) {
  const safeTools = tools.length > 0 ? tools : ['Premiere Pro', 'After Effects', 'Blender 3D'];
  const doubled = [...safeTools, ...safeTools];

  return (
    <div className="marquee-viewport py-6 md:py-gutter-xl">
      <div className="marquee-track items-center gap-10 md:gap-16">
        {doubled.map((tool, index) => (
          <div
            key={`${tool}-${index}`}
            className="shrink-0 py-1.5 md:py-gutter-sm font-headline text-body-sm sm:text-title-md text-outline hover:text-primary transition-colors duration-state-change whitespace-nowrap"
          >
            {tool}
          </div>
        ))}
      </div>
    </div>
  );
}
