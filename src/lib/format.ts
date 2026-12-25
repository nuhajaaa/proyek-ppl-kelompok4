import type { OrderCartItem, OrderWorkflowStage } from '@/types/studio';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp ' + safe.toLocaleString('id-ID');
}

export function normalizeWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '6289681961225';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('62')) return digits;
  return '62' + digits;
}

export function buildWhatsAppOrderMessage(params: {
  orderCode?: string;
  items: OrderCartItem[];
  totalAmount: number;
  dpAmount: number;
  dpPercent?: number;
  customerName: string;
  driveLink: string;
  customerPhone: string;
  deadline: string;
  notes: string;
}): string {
  const lines = params.items.map(
    (entry) => `- ${entry.qty}x ${entry.name} (${formatRupiah(entry.price * entry.qty)})`
  );

  const dpPct =
    typeof params.dpPercent === 'number' && Number.isFinite(params.dpPercent)
      ? Math.max(0, Math.min(100, Math.round(params.dpPercent)))
      : 50;

  const header = params.orderCode
    ? `Halo Admin ANINDITA Creative Studio,\nKode Pesanan: ${params.orderCode}\n\n`
    : 'Halo Admin ANINDITA Creative Studio,\n\n';

  return (
    header +
    'Saya ingin memesan layanan berikut:\n' +
    (lines.length > 0 ? lines.join('\n') : '- (Belum ada layanan dipilih)') +
    '\n\n' +
    `Total Estimasi: ${formatRupiah(params.totalAmount)}\n` +
    `Estimasi DP ${dpPct}%: ${formatRupiah(params.dpAmount)}\n\n` +
    `Nama: ${params.customerName || '-'}\n` +
    `Link File Google Drive: ${params.driveLink || '-'}\n` +
    `No. WhatsApp: ${params.customerPhone || '-'}\n` +
    `Target Selesai: ${params.deadline || '-'}\n` +
    `Catatan Brief: ${params.notes || '-'}`
  );
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = normalizeWaNumber(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function mapStageToDbStatus(
  stage: OrderWorkflowStage
): 'pending_wa' | 'processing' | 'done' | 'cancelled' {
  switch (stage) {
    case 'Menunggu DP':
      return 'pending_wa';
    case 'Proses Produksi':
    case 'Revisi':
      return 'processing';
    case 'Selesai':
      return 'done';
    case 'Dibatalkan':
      return 'cancelled';
    default:
      return 'pending_wa';
  }
}

export function formatRelativeTimeId(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Baru saja';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function shortenDriveLink(url: string): string {
  if (!url) return 'Belum dilampirkan';
  return url
    .replace(/^https?:\/\/(www\.)?drive\.google\.com\/drive\/folders\//i, 'drive.google.com/.../')
    .replace(/^https?:\/\/(www\.)?/i, '');
}

export function slugifyId(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `item-${Date.now()}`
  );
}

export const SERVICE_INQUIRY_LABELS: Record<string, string> = {
  'edit-video': 'Edit Video',
  'edit-feed': 'Edit Feed Media Sosial',
  videographer: 'Videographer',
  photographer: 'Photographer',
  '3d-logo': 'Edit 3D Animasi Logo',
  '3d-text': '3D Text Animasi',
  'paket-lengkap': 'Paket Produksi Lengkap',
};
