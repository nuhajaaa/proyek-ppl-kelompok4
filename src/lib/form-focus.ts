'use client';

/**
 * Smoothly scrolls the viewport (or nearest scrollable container) directly to
 * an element that needs attention after a validation/alert error, replays a
 * crisp shake animation, and focuses the target input without cancelling scroll.
 *
 * Mobile-aware: places targets cleanly in the upper safe zone below the sticky
 * header so they are never covered by MobileBottomNav, sticky bars, or keyboards.
 */
export function focusErrorTarget(
  target: HTMLElement | null,
  options?: {
    focusInput?: HTMLElement | null;
    block?: ScrollLogicalPosition;
  }
): void {
  if (typeof window === 'undefined' || !target) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

  if (isMobile) {
    // Position element cleanly ~96px below top edge (safely below 56px header & far above bottom nav/keyboard)
    const rect = target.getBoundingClientRect();
    const desiredTop = Math.max(0, window.scrollY + rect.top - 96);
    window.scrollTo({ top: desiredTop, behavior });
  } else {
    const block = options?.block ?? 'center';
    target.scrollIntoView({
      behavior,
      block,
      inline: 'nearest',
    });
  }

  // Replay error attention shake cleanly even on consecutive clicks
  target.classList.remove('field-error-shake');
  // Force reflow so the CSS keyframe restarts reliably
  void target.offsetWidth;
  target.classList.add('field-error-shake');
  window.setTimeout(() => {
    target.classList.remove('field-error-shake');
  }, 560);

  const inputToFocus =
    options?.focusInput ??
    (target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLButtonElement
      ? target
      : target.querySelector<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])'
        ));

  if (inputToFocus) {
    window.setTimeout(
      () => {
        try {
          inputToFocus.focus({ preventScroll: true });
          if (
            inputToFocus instanceof HTMLInputElement &&
            (inputToFocus.type === 'text' ||
              inputToFocus.type === 'email' ||
              inputToFocus.type === 'tel' ||
              inputToFocus.type === 'url' ||
              inputToFocus.type === 'password')
          ) {
            inputToFocus.select();
          }
        } catch {
          // ignore focus errors on detached elements
        }
      },
      reducedMotion ? 0 : 340
    );
  }
}
