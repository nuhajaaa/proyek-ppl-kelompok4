import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import { PricingCatalog } from '@/components/PricingCatalog';
import { getPublicFaqs, getPublicServices, getSiteSettings } from '@/lib/data';
import { isBundlingPackage } from '@/types/studio';

export const revalidate = 60;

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

  const discountHighlights = services.filter((s) => s.is_discount_highlight);
  const bundlingPackages = services.filter((s) => isBundlingPackage(s));
  const satuanServices = services.filter((s) => !isBundlingPackage(s));

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        <PricingCatalog
          discountHighlights={discountHighlights}
          bundlingPackages={bundlingPackages}
          satuanServices={satuanServices}
          faqs={faqs}
          fallbackMedia={settings.media}
          heroBg={settings.media.pricing_hero_bg}
          pagesCopy={settings.pages_copy}
        />
      </main>
      <SiteFooter
        settings={settings}
        subtitle={settings.pages_copy.pricing_footer_subtitle}
      />
    </div>
  );
}
