import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import { SplashScreen } from '@/components/SplashScreen';
import { CartFlyOverlay } from '@/components/CartFlyOverlay';
import { TypingFXOverlay } from '@/components/motion/TypingFXOverlay';
import { AdminSessionWatcher } from '@/components/AdminSessionWatcher';
import { SiteHeader } from '@/components/SiteHeader';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { getSiteSettings } from '@/lib/data';
import { buildThemeCssVars } from '@/types/studio';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: `${settings.studio_name} — Edit Video, Feed, Videografi, Fotografi & 3D Animasi`,
    description: settings.hero_subtitle,
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/favicon.png', type: 'image/png', sizes: '64x64' },
      ],
      shortcut: '/favicon.ico',
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const cssVars = buildThemeCssVars(settings) as CSSProperties;

  return (
    <html lang="id" className="scroll-smooth" style={cssVars}>
      <head>
        <link rel="preload" as="image" href="/images/anindita-splash-logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&family=Red+Hat+Text:wght@500;600;700&family=Space+Grotesk:wght@500;600;700&family=Spline+Sans+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary">
        <SplashScreen />
        <CartFlyOverlay />
        <TypingFXOverlay />
        <AdminSessionWatcher />
        <SiteHeader settings={settings} />
        {children}
        <MobileBottomNav settings={settings} />
      </body>
    </html>
  );
}
