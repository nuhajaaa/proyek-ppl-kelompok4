'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  commitMobileTabPath,
  peekMobileTabDirection,
  type MobileTabDirection,
} from '@/lib/mobile-tab-transition';

interface MobileTabTransitionProps {
  children: ReactNode;
}

/**
 * Provides smooth directional horizontal tab transitions on both mobile & desktop
 * while preserving `backwards` fill + `transform: none` end state so fixed/sticky
 * elements never get trapped.
 */
export function MobileTabTransition({ children }: MobileTabTransitionProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith('/admin');
  const [direction] = useState<MobileTabDirection>(() =>
    typeof window !== 'undefined' && !isAdminRoute ? peekMobileTabDirection(pathname) : 'none'
  );

  useEffect(() => {
    if (isAdminRoute) return;
    commitMobileTabPath(pathname);
    // Ensure switching tabs without an explicit #hash anchor always lands cleanly at the top
    if (typeof window !== 'undefined' && !window.location.hash && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [pathname, isAdminRoute]);

  if (isAdminRoute) {
    return <>{children}</>;
  }

  const transitionClass =
    direction === 'forward'
      ? 'animate-mobile-tab-forward md:animate-desktop-tab-forward'
      : direction === 'backward'
        ? 'animate-mobile-tab-backward md:animate-desktop-tab-backward'
        : 'animate-page-enter';

  return <div className={transitionClass}>{children}</div>;
}
