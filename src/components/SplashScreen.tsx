'use client';

import { useEffect } from 'react';

/**
 * 5-second loading overlay has been replaced by smooth directional tab transitions
 * on both mobile and desktop. Ensures document splash state is immediately ready
 * so hero choreography and scroll reveals run cleanly with zero delay.
 */
export function SplashScreen() {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
      document.documentElement.dataset.splash = 'ready';
      window.dispatchEvent(new Event('anindita-splash-ready'));
    }
  }, []);

  return null;
}
