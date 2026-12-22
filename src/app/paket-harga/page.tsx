import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PricingCatalog } from '@/components/PricingCatalog';
import { getPublicFaqs, getPublicServices, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Paket & Harga Layanan — ANINDITA Creative Studio',
  description:
    'Harga transparan tanpa biaya tersembunyi untuk promo diskon spesial, paket bundling hemat, dan layanan satuan kreatif ANINDITA.',
};

export default async function PaketHargaPage() {
  const [settings, services, faqs] = await Promise.all([
    getSiteSettings(),
    getPublicServices(),
    getPublicFaqs(),
  ]);

  const discountHighlights = services
    .filter((s) => s.is_discount_highlight)
    .slice(0, 3);
  const bundlingPackages = services.filter((s) => s.service_type === 'bundling');
  const satuanServices = services.filter((s) => s.service_type === 'satuan');

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader settings={settings} />
      <main className="flex-1">
        <PricingCatalog
          discountHighlights={discountHighlights}
          bundlingPackages={bundlingPackages}
          satuanServices={satuanServices}
          faqs={faqs}
          badge={settings.pages_copy.pricing_badge}
          title={settings.pages_copy.pricing_title}
          subtitle={settings.pages_copy.pricing_subtitle}
        />
      </main>
      <SiteFooter
        settings={settings}
        subtitle="Ceritakan paket atau layanan yang Anda butuhkan. Tim ANINDITA siap membantu mewujudkan visual brand yang cerah dan berkarakter."
      />
    </div>
  );
}
