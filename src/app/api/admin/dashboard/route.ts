import { NextResponse } from 'next/server';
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

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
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

  const orders = (ordersRes.data ?? []).map(mapOrderRow);
  const inquiries = (inquiriesRes.data ?? []).map(mapInquiryRow);
  const services = (servicesRes.data ?? []).map(mapServiceRow);
  const portfolio = (portfolioRes.data ?? []).map(mapPortfolioRow);
  const testimonials = (testimonialsRes.data ?? []).map(mapTestimonialRow);
  const faqs = (faqsRes.data ?? []).map(mapFaqRow);

  const activeOrders = orders.filter(
    (o) => o.workflow_stage !== 'Selesai' && o.workflow_stage !== 'Dibatalkan'
  );
  const monthlyRevenue = orders
    .filter((o) => o.workflow_stage !== 'Dibatalkan')
    .reduce((sum, o) => sum + o.total, 0);
  const reviewCount = orders.filter((o) => o.workflow_stage === 'Revisi').length;
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  // Dynamic service demand breakdown from real order items
  const buckets: Record<string, number> = {
    'Edit Video Reels & TikTok': 0,
    'Edit 3D Animasi Logo & Text': 0,
    'Paket Studio Populer & Bundling': 0,
    'Videographer, Photographer & Feed': 0,
  };

  let totalItemUnits = 0;
  for (const order of orders) {
    for (const item of order.items) {
      const qty = Math.max(1, item.qty);
      totalItemUnits += qty;
      const key = `${item.id} ${item.name}`.toLowerCase();
      if (key.includes('3d')) {
        buckets['Edit 3D Animasi Logo & Text'] += qty;
      } else if (key.includes('paket') || key.includes('studio') || key.includes('starter') || key.includes('produksi-penuh')) {
        buckets['Paket Studio Populer & Bundling'] += qty;
      } else if (key.includes('video') && !key.includes('videographer')) {
        buckets['Edit Video Reels & TikTok'] += qty;
      } else {
        buckets['Videographer, Photographer & Feed'] += qty;
      }
    }
  }

  const serviceBreakdown = Object.entries(buckets).map(([label, count]) => ({
    label,
    count,
    percent: totalItemUnits > 0 ? Math.round((count / totalItemUnits) * 100) : 25,
  }));

  return NextResponse.json({
    admin: guard.admin,
    kpis: {
      active_orders: activeOrders.length,
      total_orders: orders.length,
      monthly_revenue: monthlyRevenue,
      waiting_review: reviewCount,
      total_inquiries: inquiries.length,
      new_inquiries: newInquiriesCount,
    },
    service_breakdown: serviceBreakdown,
    orders,
    inquiries,
    services,
    portfolio,
    testimonials,
    faqs,
    settings,
  });
}
