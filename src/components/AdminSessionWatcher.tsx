'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  clearAdminTabSession,
  fireAdminLogoutBeacon,
  hasAdminTabSessionActive,
} from '@/lib/admin-session';

function isProtectedAdminPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === '/admin' ||
    (pathname.startsWith('/admin/') &&
      pathname !== '/admin/login' &&
      pathname !== '/admin/reset-password')
  );
}

/**
 * Mounted once in RootLayout so it survives client-side route transitions.
 * Automatically logs out the admin whenever they leave the /admin workspace:
 * - Client-side navigation from /admin to any public page or /admin/login
 * - Closing the /admin tab, closing the browser, or navigating to an external URL (pagehide)
 * - Browser back/forward restoration from bfcache (pageshow.persisted)
 *
 * Opening a public preview in a new tab (target="_blank" rel="noopener noreferrer")
 * has an empty per-tab sessionStorage and does NOT disturb the still-open /admin tab.
 */
export function AdminSessionWatcher() {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(pathname);

  // 1. Detect client-side route transitions leaving /admin
  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = pathname;

    const wasInAdmin = isProtectedAdminPath(prevPath);
    const nowInAdmin = isProtectedAdminPath(pathname);

    if (wasInAdmin && !nowInAdmin) {
      fireAdminLogoutBeacon();
      return;
    }

    // Safety net: if this exact tab previously held an admin session and is now on a public page
    if (
      pathname &&
      !pathname.startsWith('/admin') &&
      !pathname.startsWith('/auth') &&
      hasAdminTabSessionActive()
    ) {
      fireAdminLogoutBeacon();
    }
  }, [pathname]);

  // 2. While inside /admin, log out automatically on tab close / external navigation / bfcache restore
  useEffect(() => {
    if (!isProtectedAdminPath(pathname)) return;

    const handlePageHide = () => {
      fireAdminLogoutBeacon();
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        clearAdminTabSession();
        fireAdminLogoutBeacon();
        window.location.replace('/admin/login');
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [pathname]);

  return null;
}
