import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CheckoutWorkspace } from '@/components/CheckoutWorkspace';
import { getPublicServices, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Keranjang & Checkout WhatsApp — ANINDITA Creative Studio',
  description:
    'Pilih layanan kreatif ANINDITA, isi brief singkat, dan kirim pesanan langsung ke WhatsApp admin.',
};

export default async function CheckoutPage() {
  const [settings, services] = await Promise.all([getSiteSettings(), getPublicServices()]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader settings={settings} />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-page-margin py-section text-center font-body text-body-md text-outline">
              Memuat keranjang layanan...
            </div>
          }
        >
          <CheckoutWorkspace
            catalog={services}
            adminWaNumber={settings.wa_number}
            badge={settings.pages_copy.checkout_badge}
            title={settings.pages_copy.checkout_title}
            subtitle={settings.pages_copy.checkout_subtitle}
          />
        </Suspense>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
