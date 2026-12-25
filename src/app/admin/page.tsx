import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/supabase/server';
import {
  getFreshSiteSettings,
  mapFaqRow,
  mapInquiryRow,
  mapOrderRow,
  mapPortfolioRow,
  mapServiceRow,
  mapTestimonialRow,
} from '@/lib/data';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { AdminAccessDenied } from '@/components/AdminAccessDenied';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ANINDITA — Admin Dashboard',
  description: 'Kelola pesanan masuk, katalog paket layanan, portofolio, testimoni, pesan kolaborasi, dan konten website ANINDITA.',
};

export default async function AdminPage() {
  const guard = await requireAdmin();

  if (!guard.ok) {
    if (guard.status === 401) {
      redirect('/admin/login');
    }
    return <AdminAccessDenied />;
  }

  const [ordersRes, inquiriesRes, servicesRes, portfolioRes, testimonialsRes, faqsRes, settings] =
    await Promise.all([
      guard.supabase.from('orders').select('*').order('created_at', { ascending: false }),
      guard.supabase.from('inquiries').select('*').order('created_at', { ascending: false }),
      guard.supabase
        .from('services')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
      guard.supabase
        .from('portfolio')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      guard.supabase.from('testimonials').select('*').order('sort_order', { ascending: true }),
      guard.supabase
        .from('faqs')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      getFreshSiteSettings(),
    ]);

  return (
    <AdminDashboardClient
      admin={guard.admin}
      initialOrders={(ordersRes.data ?? []).map(mapOrderRow)}
      initialInquiries={(inquiriesRes.data ?? []).map(mapInquiryRow)}
      initialServices={(servicesRes.data ?? []).map(mapServiceRow)}
      initialPortfolio={(portfolioRes.data ?? []).map(mapPortfolioRow)}
      initialTestimonials={(testimonialsRes.data ?? []).map(mapTestimonialRow)}
      initialFaqs={(faqsRes.data ?? []).map(mapFaqRow)}
      initialSettings={settings}
    />
  );
}
