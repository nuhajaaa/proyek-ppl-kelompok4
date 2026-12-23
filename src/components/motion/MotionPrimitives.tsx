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
/* 2. CINEMATIC SCROLL-REVEAL WRAPPER (Blur-to-Sharp & Clip-Path Curtain)     */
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
  'fade-up': 'translate3d(0, 28px, 0)',
  'fade-down': 'translate3d(0, -22px, 0)',
  'fade-left': 'translate3d(32px, 0, 0)',
  'fade-right': 'translate3d(-32px, 0, 0)',
  'zoom-in': 'scale(0.94) translate3d(0, 16px, 0)',
  curtain: 'scale(1.04) translate3d(0, 18px, 0)',
  fade: 'translate3d(0, 0, 0)',
};

export function Reveal({
  children,
  variant = 'fade-up',
  delay = 0,
  duration = 720,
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

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      setVisible(true);
      if (once) return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once]);

  const isCurtain = variant === 'curtain';
  const style: CSSProperties = {
    opacity: visible ? 1 : 0,
    transform: visible ? 'translate3d(0, 0, 0) scale(1)' : HIDDEN_TRANSFORM[variant],
    filter: visible ? 'blur(0px)' : isCurtain ? 'blur(2px)' : 'blur(6px)',
    clipPath: isCurtain
      ? visible
        ? 'inset(0% 0% 0% 0% round 12px)'
        : 'inset(12% 0% 12% 0% round 12px)'
      : undefined,
    transitionProperty: isCurtain
      ? 'opacity, transform, filter, clip-path'
      : 'opacity, transform, filter',
    transitionDuration: `${duration}ms`,
    transitionDelay: `${delay}ms`,
    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
    willChange: visible ? 'auto' : 'opacity, transform, filter',
  };

  return (
    <div ref={ref} style={style} className={className}>
      {children}
    </div>
  );
}

/* ========================================================================== */
/* 3. REAL SCROLL-DRIVEN PARALLAX WRAPPER FOR EXISTING BACKGROUNDS            */
/* ========================================================================== */

interface ScrollParallaxProps {
  children: ReactNode;
  speed?: number;
  className?: string;
}

export function ScrollParallax({
  children,
  speed = 0.14,
  className = '',
}: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerDelta = rect.top + rect.height / 2 - window.innerHeight / 2;
      const clamped = Math.max(-48, Math.min(48, centerDelta * speed));
      setOffsetY(Number(clamped.toFixed(1)));
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: `translate3d(0, ${offsetY}px, 0) scale(1.08)`,
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
}

/* ========================================================================== */
/* 4. AUTONOMOUS + INTERACTIVE 3D TILT SHOWCASE FRAME (ZERO OVERLAY BADGES)   */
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
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 7).toFixed(2)),
      ry: Number((x * 8).toFixed(2)),
      active: true,
    });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0, active: false });
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: '1000px' }}
      className="relative group"
    >
      <div
        style={
          tilt.active
            ? {
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.018)`,
              transition: 'transform 140ms ease-out, box-shadow 280ms ease-out',
            }
            : {
              animationDelay: `${phaseDelayMs}ms`,
            }
        }
        className={`media-frame media-auto-sheen rounded-md overflow-hidden border border-outline-variant bg-surface-container group-hover:border-primary/70 ${tilt.active ? 'shadow-xl' : 'animate-auto-tilt-3d'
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
  );
}

/* ========================================================================== */
/* 5. ANIMATED COUNTER FOR EXISTING METRICS, KPI & CURRENCY                   */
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
  duration = 950,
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

    const runAnimation = () => {
      if (started) return;
      started = true;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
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

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      runAnimation();
      return () => cancelAnimationFrame(rafId);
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
