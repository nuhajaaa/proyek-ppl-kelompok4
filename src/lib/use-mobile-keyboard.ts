'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Returns true ONLY for real text-entry controls that open a mobile software keyboard.
 * Explicitly excludes <select>, checkboxes, radios, buttons, and disabled/read-only fields
 * because native <select> pickers retain DOM focus after closing and do not open a text keyboard.
 */
export function isTextKeyboardTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;

  const tag = el.tagName;
  if (tag === 'TEXTAREA') {
    const textarea = el as HTMLTextAreaElement;
    return !textarea.readOnly && !textarea.disabled;
  }

  if (tag === 'INPUT') {
    const input = el as HTMLInputElement;
    if (input.readOnly || input.disabled) return false;
    const type = (input.type || 'text').toLowerCase();
    return ![
      'checkbox',
      'radio',
      'button',
      'submit',
      'reset',
      'file',
      'range',
      'color',
      'hidden',
      'image',
    ].includes(type);
  }

  return el.isContentEditable;
}

/**
 * Detects whether an actual on-screen virtual keyboard is currently covering the bottom
 * of the mobile viewport.
 *
 * Guarantees floating mobile navigation bars NEVER get stuck hidden:
 * - Never hides on <select> dropdowns.
 * - Requires both a focused text-entry control AND a real viewport height drop (> 140px),
 *   so desktop mobile emulators, hardware keyboards, and dismissed Android/iOS soft keyboards
 *   never leave the bottom navigation bar vanished.
 * - Resets immediately on route/tab switches, orientation changes, and visibility changes.
 */
export function useMobileKeyboardOpen(
  enabled: boolean,
  maxWidthPx: number,
  resetKey?: string
): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const baselineHeightRef = useRef(0);
  const lastWidthRef = useRef(0);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setKeyboardOpen(false);
  }, [enabled, resetKey]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setKeyboardOpen(false);
      return;
    }

    const vv = window.visualViewport;
    const getViewportHeight = () => (vv ? vv.height : window.innerHeight);
    const getViewportWidth = () => (vv ? vv.width : window.innerWidth);

    baselineHeightRef.current = Math.max(window.innerHeight, getViewportHeight());
    lastWidthRef.current = getViewportWidth();

    const mediaQuery = window.matchMedia(`(max-width: ${maxWidthPx}px)`);

    const evaluate = () => {
      if (!mediaQuery.matches) {
        setKeyboardOpen(false);
        return;
      }

      const currentW = getViewportWidth();
      const currentH = getViewportHeight();

      // Orientation or viewport width change resets baseline height
      if (Math.abs(currentW - lastWidthRef.current) > 40) {
        lastWidthRef.current = currentW;
        baselineHeightRef.current = Math.max(window.innerHeight, currentH);
        setKeyboardOpen(false);
        return;
      }

      const focused = isTextKeyboardTarget(document.activeElement);
      if (!focused) {
        baselineHeightRef.current = Math.max(baselineHeightRef.current, currentH);
        setKeyboardOpen(false);
        return;
      }

      // Only report keyboard open when an on-screen keyboard measurably shrinks the viewport
      const heightDrop = baselineHeightRef.current - currentH;
      setKeyboardOpen(heightDrop > 140);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!mediaQuery.matches) return;
      if (isTextKeyboardTarget(e.target)) {
        if (blurTimerRef.current) {
          clearTimeout(blurTimerRef.current);
          blurTimerRef.current = null;
        }
        evaluate();
      } else {
        setKeyboardOpen(false);
      }
    };

    const onFocusOut = () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
      blurTimerRef.current = setTimeout(evaluate, 120);
    };

    const onViewportResize = () => {
      evaluate();
    };

    const onReset = () => {
      setKeyboardOpen(false);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    window.addEventListener('resize', onViewportResize, { passive: true });
    window.addEventListener('blur', onReset);
    document.addEventListener('visibilitychange', onReset);
    vv?.addEventListener('resize', onViewportResize);

    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('resize', onViewportResize);
      window.removeEventListener('blur', onReset);
      document.removeEventListener('visibilitychange', onReset);
      vv?.removeEventListener('resize', onViewportResize);
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, [enabled, maxWidthPx]);

  return keyboardOpen;
}
