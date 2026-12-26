'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface AdminAuthBackdropProps {
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Editorial, studio-grade animated backdrop for Admin Sign-In & Password Reset.
 * - Clean daylight cyclorama canvas with subtle matte grain & architectural hairline grid
 * - 60fps generative optical silk-ribbon wave contours that bend smoothly with cursor movement
 * - Minimal 1px cinema viewfinder corner crop marks (zero floating icons, zero particle spiderwebs)
 * - Crisp opaque white elevated card with layered optical studio shadow
 */
export function AdminAuthBackdrop({ children, footer }: AdminAuthBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let time = 0;
    let lastTimestamp = 0;

    // Smoothly damped cursor influence field (in viewport px)
    const pointer = {
      x: -9999,
      y: -9999,
      smoothX: -9999,
      smoothY: -9999,
      strength: 0,
      targetStrength: 0,
    };

    function resize() {
      if (!canvas || !container || !ctx) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onPointerMove(e: PointerEvent) {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      if (pointer.smoothX < -5000) {
        pointer.smoothX = pointer.x;
        pointer.smoothY = pointer.y;
      }
      pointer.targetStrength = 1;
    }

    function onPointerLeave() {
      pointer.targetStrength = 0;
    }

    /**
     * Computes Y position along a flowing diagonal silk-ribbon wave.
     */
    function sampleRibbonY(
      nx: number,
      lineRatio: number,
      t: number,
      bundle: 'primary' | 'secondary'
    ): number {
      const isPrimary = bundle === 'primary';
      // Gentle editorial diagonal sweep from lower-left toward upper-right
      const diagSlope = isPrimary ? -0.34 : -0.22;
      const baseCenterY = height * (isPrimary ? 0.56 : 0.44);
      const bandSpread = Math.min(height * (isPrimary ? 0.28 : 0.22), isPrimary ? 230 : 175);
      const centeredOffset = (lineRatio - 0.5) * bandSpread;

      // Envelope narrows gracefully near outer left/right margins like taut silk fabric
      const envelope = 0.52 + 0.48 * Math.sin(nx * Math.PI);

      // Multi-harmonic smooth wave (calm, slow, architectural cadence)
      const phaseShift = lineRatio * (isPrimary ? 2.15 : 2.65);
      const w1 =
        Math.sin(nx * (isPrimary ? 4.2 : 3.4) + t * (isPrimary ? 0.55 : -0.42) + phaseShift) *
        (isPrimary ? 42 : 34);
      const w2 =
        Math.cos(nx * (isPrimary ? 7.1 : 5.8) - t * (isPrimary ? 0.34 : 0.28) + phaseShift * 0.7) *
        (isPrimary ? 18 : 14);
      const w3 =
        Math.sin(nx * 2.1 + t * 0.22 - lineRatio * 1.4) * (isPrimary ? 24 : 18);

      let y =
        baseCenterY +
        (nx - 0.5) * width * diagSlope * 0.45 +
        centeredOffset * envelope +
        (w1 + w2 + w3) * envelope;

      // Whisper-smooth cursor deflection (bends silk lines gently away/toward pointer)
      if (pointer.strength > 0.005) {
        const px = nx * width;
        const dx = px - pointer.smoothX;
        const dy = y - pointer.smoothY;
        const radius = Math.min(width * 0.26, 260);
        const distSq = dx * dx + dy * dy;
        const radSq = radius * radius;
        if (distSq < radSq) {
          const falloff = 1 - distSq / radSq;
          const smoothFalloff = falloff * falloff;
          const pushDir = dy >= 0 ? 1 : -1;
          y += pushDir * smoothFalloff * pointer.strength * (isPrimary ? 26 : 16);
        }
      }

      return y;
    }

    function drawBundle(
      t: number,
      bundle: 'primary' | 'secondary',
      lineCount: number
    ) {
      if (!ctx) return;
      const isPrimary = bundle === 'primary';
      const segments = width < 640 ? 44 : 84;
      const stepX = width / segments;

      const topPoints: [number, number][] = [];
      const bottomPoints: [number, number][] = [];

      for (let i = 0; i < lineCount; i += 1) {
        const ratio = lineCount > 1 ? i / (lineCount - 1) : 0.5;
        // Peak visibility along the middle curves, feathering cleanly at the edges of the ribbon
        const bell = Math.sin(ratio * Math.PI);
        const alpha = isPrimary
          ? 0.045 + bell * 0.16
          : 0.03 + bell * 0.085;

        // Horizontal gradient so every ribbon line fades softly into the left & right edges
        const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
        if (isPrimary) {
          strokeGrad.addColorStop(0, 'rgba(0, 83, 219, 0)');
          strokeGrad.addColorStop(0.16, `rgba(0, 83, 219, ${(alpha * 0.78).toFixed(3)})`);
          strokeGrad.addColorStop(0.5, `rgba(0, 83, 219, ${alpha.toFixed(3)})`);
          strokeGrad.addColorStop(0.84, `rgba(2, 132, 199, ${(alpha * 0.72).toFixed(3)})`);
          strokeGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
        } else {
          strokeGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
          strokeGrad.addColorStop(0.2, `rgba(51, 65, 85, ${(alpha * 0.7).toFixed(3)})`);
          strokeGrad.addColorStop(0.55, `rgba(2, 132, 199, ${alpha.toFixed(3)})`);
          strokeGrad.addColorStop(0.85, `rgba(0, 83, 219, ${(alpha * 0.65).toFixed(3)})`);
          strokeGrad.addColorStop(1, 'rgba(0, 83, 219, 0)');
        }

        ctx.beginPath();
        for (let s = 0; s <= segments; s += 1) {
          const x = s * stepX;
          const nx = s / segments;
          const y = sampleRibbonY(nx, ratio, t, bundle);

          if (i === 0) topPoints.push([x, y]);
          if (i === lineCount - 1) bottomPoints.push([x, y]);

          if (s === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = isPrimary ? (bell > 0.75 ? 1.15 : 0.85) : 0.75;
        ctx.stroke();
      }

      // Whisper-soft translucent silk volume inside the primary ribbon band
      if (isPrimary && topPoints.length > 1 && bottomPoints.length === topPoints.length) {
        ctx.beginPath();
        ctx.moveTo(topPoints[0][0], topPoints[0][1]);
        for (let s = 1; s < topPoints.length; s += 1) {
          ctx.lineTo(topPoints[s][0], topPoints[s][1]);
        }
        for (let s = bottomPoints.length - 1; s >= 0; s -= 1) {
          ctx.lineTo(bottomPoints[s][0], bottomPoints[s][1]);
        }
        ctx.closePath();

        const fillGrad = ctx.createLinearGradient(0, height * 0.25, width, height * 0.75);
        fillGrad.addColorStop(0, 'rgba(0, 83, 219, 0)');
        fillGrad.addColorStop(0.3, 'rgba(0, 83, 219, 0.032)');
        fillGrad.addColorStop(0.6, 'rgba(2, 132, 199, 0.042)');
        fillGrad.addColorStop(1, 'rgba(0, 83, 219, 0)');
        ctx.fillStyle = fillGrad;
        ctx.fill();
      }
    }

    function render(now: number) {
      if (!ctx) return;

      if (document.hidden) {
        lastTimestamp = now;
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const dt = lastTimestamp ? Math.min(0.05, (now - lastTimestamp) / 1000) : 0.016;
      lastTimestamp = now;

      if (!reducedMotion) {
        time += dt;
      }

      // Smooth cursor interpolation
      pointer.strength += (pointer.targetStrength - pointer.strength) * 0.07;
      if (pointer.x > -5000) {
        pointer.smoothX += (pointer.x - pointer.smoothX) * 0.09;
        pointer.smoothY += (pointer.y - pointer.smoothY) * 0.09;
      }

      ctx.clearRect(0, 0, width, height);

      const compact = width < 640;
      drawBundle(time, 'secondary', compact ? 7 : 10);
      drawBundle(time, 'primary', compact ? 11 : 17);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    resize();
    // Render initial static frame immediately (and continue loop unless reduced-motion)
    rafId = window.requestAnimationFrame(render);

    window.addEventListener('resize', resize, { passive: true });
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="auth-studio-stage relative min-h-screen w-full overflow-hidden flex flex-col justify-center items-center px-4 sm:px-page-margin py-8 sm:py-section isolate"
    >
      {/* Subtle architectural structural hairline rails framing the center column */}
      <div
        className="pointer-events-none absolute inset-0 -z-20 flex justify-center"
        aria-hidden="true"
      >
        <div className="w-full max-w-[1120px] h-full border-x border-slate-900/[0.035] hidden lg:block" />
      </div>
      <div
        className="pointer-events-none absolute inset-0 -z-20 flex items-center"
        aria-hidden="true"
      >
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-900/[0.045] to-transparent" />
      </div>

      {/* 60fps Generative Optical Silk-Ribbon Wave Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />

      {/* Tactile fine analog studio paper/film grain (2.2% opacity) */}
      <div className="auth-studio-grain pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />

      {/* Minimal 1px Cinema Viewfinder Corner Registration Marks (Desktop/Tablet) */}
      <div
        className="pointer-events-none absolute inset-5 sm:inset-8 lg:inset-10 -z-10 hidden sm:block"
        aria-hidden="true"
      >
        <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-slate-400/45" />
        <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-slate-400/45" />
        <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-slate-400/45" />
        <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-slate-400/45" />
      </div>

      {/* Crisp Opaque Pure-White Executive Auth Card */}
      <div className="auth-studio-card relative z-10 w-full max-w-[408px] flex flex-col items-center">
        <div className="w-full rounded-[14px] bg-white border border-slate-200/95 p-7 sm:p-9 flex flex-col gap-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_30px_-10px_rgba(15,23,42,0.08),0_28px_56px_-22px_rgba(15,23,42,0.1)]">
          {children}
        </div>
        {footer && <div className="mt-5 flex items-center justify-center">{footer}</div>}
      </div>
    </div>
  );
}
