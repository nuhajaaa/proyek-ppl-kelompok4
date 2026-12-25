import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import type { OrderRecord } from '@/types/studio';

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function sanitizePdfText(value: string): string {
  return String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatRupiahDot(amount: number, withDecimals = false): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toLocaleString('id-ID');
  return withDecimals ? `Rp. ${formatted},00` : `Rp. ${formatted}`;
}

function formatIndonesianInvoiceDate(isoDate: string): string {
  const d = new Date(isoDate);
  const target = Number.isNaN(d.getTime()) ? new Date() : d;
  // Format in Asia/Jakarta (WIB) so date matches Indonesian business timezone
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(target);

    const weekdayMap: Record<string, string> = {
      Sun: 'Minggu',
      Mon: 'Senin',
      Tue: 'Selasa',
      Wed: 'Rabu',
      Thu: 'Kamis',
      Fri: 'Jumat',
      Sat: 'Sabtu',
    };
    const wdRaw = parts.find((p) => p.type === 'weekday')?.value ?? '';
    const day = parts.find((p) => p.type === 'day')?.value ?? String(target.getDate());
    const monthNum = Number(parts.find((p) => p.type === 'month')?.value ?? target.getMonth() + 1);
    const year = parts.find((p) => p.type === 'year')?.value ?? String(target.getFullYear());
    const dayName = weekdayMap[wdRaw] ?? DAYS_ID[target.getDay()];
    const monthName = MONTHS_ID[Math.max(0, Math.min(11, monthNum - 1))] ?? 'Jan';
    return `${dayName}, ${day} ${monthName} ${year}`;
  } catch {
    return `${DAYS_ID[target.getDay()]}, ${target.getDate()} ${MONTHS_ID[target.getMonth()]} ${target.getFullYear()}`;
  }
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const cleaned = sanitizePdfText(text);
  if (!cleaned) return [''];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Handle exceptionally long single word
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export interface InvoicePaymentInfo {
  accountName?: string;
  accountNumber?: string;
  signerName?: string;
}

export async function generateOrderInvoicePdf(
  order: OrderRecord,
  payment?: InvoicePaymentInfo
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Invoice ${order.order_code} - ANINDITA Creative Studio`);
  pdfDoc.setAuthor('ANINDITA Creative Studio');
  pdfDoc.setSubject(`Invoice Pesanan ${order.order_code}`);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // A4 Portrait (595.28 x 841.89 pt)
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const page = pdfDoc.addPage([pageWidth, pageHeight]);

  const marginLeft = 72;
  const marginRight = 72;
  const rightEdge = pageWidth - marginRight;
  const contentWidth = pageWidth - marginLeft - marginRight; // 451.28 pt

  const black = rgb(0, 0, 0);
  const grayBg = rgb(0.855, 0.855, 0.855); // #DADADA matching reference shaded table
  const subtleGray = rgb(0.32, 0.32, 0.32);

  // =========================================================================
  // 1. HEADER: "INVOICE" (left) + Official Black ANINDITA Crest Logo (right)
  // =========================================================================
  const headerBaselineY = pageHeight - 134;
  page.drawText('INVOICE', {
    x: marginLeft + 4,
    y: headerBaselineY,
    size: 36,
    font: fontBold,
    color: black,
  });

  try {
    const logoPath = path.join(process.cwd(), 'public', 'images', 'anindita-invoice-logo.png');
    const logoBytes = await fs.readFile(logoPath);
    const logoImage = await pdfDoc.embedPng(logoBytes);
    const targetLogoWidth = 128;
    const scale = targetLogoWidth / logoImage.width;
    const targetLogoHeight = logoImage.height * scale;

    page.drawImage(logoImage, {
      x: rightEdge - targetLogoWidth - 6,
      y: headerBaselineY - 12,
      width: targetLogoWidth,
      height: targetLogoHeight,
    });
  } catch {
    // Fallback text wordmark if logo PNG is unavailable
    const fallback = 'anindita';
    const w = fontBold.widthOfTextAtSize(fallback, 24);
    page.drawText(fallback, {
      x: rightEdge - w - 6,
      y: headerBaselineY + 4,
      size: 24,
      font: fontBold,
      color: black,
    });
  }

  // Solid Black Horizontal Divider Line
  const dividerY = headerBaselineY - 34;
  page.drawLine({
    start: { x: marginLeft, y: dividerY },
    end: { x: rightEdge, y: dividerY },
    thickness: 1.5,
    color: black,
  });

  // =========================================================================
  // 2. METADATA ROW: KEPADA (left) + TANGGAL & NO. INVOICE (right)
  // =========================================================================
  const metaTopY = dividerY - 32;

  // Left: KEPADA :
  page.drawText('KEPADA :', {
    x: marginLeft + 4,
    y: metaTopY,
    size: 11,
    font: fontBold,
    color: black,
  });

  const customerLines = wrapText(
    order.customer_name || 'Klien ANINDITA',
    fontRegular,
    11,
    contentWidth * 0.48
  );
  let leftMetaY = metaTopY - 16;
  for (const line of customerLines) {
    page.drawText(line, {
      x: marginLeft + 4,
      y: leftMetaY,
      size: 11,
      font: fontRegular,
      color: black,
    });
    leftMetaY -= 15;
  }

  if (order.brand_name) {
    page.drawText(sanitizePdfText(order.brand_name), {
      x: marginLeft + 4,
      y: leftMetaY,
      size: 10,
      font: fontRegular,
      color: subtleGray,
    });
    leftMetaY -= 14;
  }

  if (order.customer_phone) {
    page.drawText(sanitizePdfText(order.customer_phone), {
      x: marginLeft + 4,
      y: leftMetaY,
      size: 10,
      font: fontRegular,
      color: subtleGray,
    });
    leftMetaY -= 14;
  }

  // Right: TANGGAL : & NO. INVOICE :
  const drawRightText = (text: string, y: number, font: PDFFont, size: number) => {
    const clean = sanitizePdfText(text);
    const width = font.widthOfTextAtSize(clean, size);
    page.drawText(clean, {
      x: rightEdge - width,
      y,
      size,
      font,
      color: black,
    });
  };

  drawRightText('TANGGAL :', metaTopY, fontBold, 11);
  drawRightText(formatIndonesianInvoiceDate(order.created_at), metaTopY - 16, fontRegular, 11);

  const invoiceNoLabelY = metaTopY - 40;
  const cleanInvoiceNo = sanitizePdfText(order.order_code || order.id).replace(/^#/, '');
  drawRightText('NO. INVOICE :', invoiceNoLabelY, fontBold, 11);
  drawRightText(cleanInvoiceNo, invoiceNoLabelY - 16, fontRegular, 11);

  // =========================================================================
  // 3. ITEMS TABLE: KETERANGAN | HARGA | JUMLAH | TOTAL (Shaded Gray Body)
  // =========================================================================
  const tableHeaderY = Math.min(leftMetaY, invoiceNoLabelY - 16) - 34;

  // Column x boundaries (sum = 451.28pt)
  const col1X = marginLeft;
  const col1W = 200;
  const col2X = col1X + col1W;
  const col2W = 92;
  const col3X = col2X + col2W;
  const col3W = 62;
  const col4X = col3X + col3W;
  const col4W = contentWidth - col1W - col2W - col3W; // 97.28

  const drawCenteredInCol = (
    text: string,
    colX: number,
    colW: number,
    y: number,
    font: PDFFont,
    size: number
  ) => {
    const clean = sanitizePdfText(text);
    const w = font.widthOfTextAtSize(clean, size);
    page.drawText(clean, {
      x: colX + (colW - w) / 2,
      y,
      size,
      font,
      color: black,
    });
  };

  // Header Labels
  drawCenteredInCol('KETERANGAN', col1X, col1W, tableHeaderY, fontBold, 11);
  drawCenteredInCol('HARGA', col2X, col2W, tableHeaderY, fontBold, 11);
  drawCenteredInCol('JUMLAH', col3X, col3W, tableHeaderY, fontBold, 11);
  drawCenteredInCol('TOTAL', col4X, col4W, tableHeaderY, fontBold, 11);

  // Prepare line items (fallback to service_summary if items array is empty)
  const lineItems =
    order.items && order.items.length > 0
      ? order.items
      : [
          {
            id: 'summary',
            name: order.service_summary || 'Layanan Kreatif ANINDITA',
            price: order.total,
            original_price: null,
            qty: 1,
          },
        ];

  const rowLayouts = lineItems.map((item) => {
    const hasItemDiscount =
      typeof item.original_price === 'number' && item.original_price > item.price;
    const itemDiscountPct =
      hasItemDiscount && item.original_price
        ? Math.round(((item.original_price - item.price) / item.original_price) * 100)
        : 0;
    const wrappedName = wrapText(item.name, fontRegular, 11, col1W - 18);
    const lineHeight = 15;
    const nameBlockHeight = wrappedName.length * lineHeight + (hasItemDiscount ? 13 : 0);
    const priceBlockHeight = hasItemDiscount ? 28 : 16;
    const rowHeight = Math.max(30, Math.max(nameBlockHeight, priceBlockHeight) + 14);
    return {
      item,
      hasItemDiscount,
      itemDiscountPct,
      wrappedName,
      lineHeight,
      rowHeight,
    };
  });

  const bodyTopY = tableHeaderY - 10;
  const naturalBodyHeight =
    rowLayouts.reduce((sum, r) => sum + r.rowHeight, 0) + 20;
  // Preserve balanced gray box proportion like reference PDF even with 1–2 items
  const bodyHeight = Math.max(112, Math.min(naturalBodyHeight, 340));
  const bodyBottomY = bodyTopY - bodyHeight;

  // Shaded Gray Background Block
  page.drawRectangle({
    x: marginLeft,
    y: bodyBottomY,
    width: contentWidth,
    height: bodyHeight,
    color: grayBg,
  });

  // Render Each Item Row Inside Shaded Block
  let cursorY = bodyTopY - 22;
  for (const row of rowLayouts) {
    if (cursorY < bodyBottomY + 14) break;

    const { item, hasItemDiscount, itemDiscountPct, wrappedName, lineHeight, rowHeight } = row;
    let nameY = cursorY;
    for (const line of wrappedName) {
      page.drawText(line, {
        x: col1X + 8,
        y: nameY,
        size: 11,
        font: fontRegular,
        color: black,
      });
      nameY -= lineHeight;
    }

    if (hasItemDiscount && item.original_price) {
      const savings = (item.original_price - item.price) * item.qty;
      const promoLabel = sanitizePdfText(
        `Diskon -${itemDiscountPct}% (Hemat ${formatRupiahDot(savings)})`
      );
      page.drawText(promoLabel, {
        x: col1X + 8,
        y: nameY + 2,
        size: 8.5,
        font: fontRegular,
        color: subtleGray,
      });
    }

    // Column 2: HARGA (strikethrough normal price + discounted selling price when discounted)
    if (hasItemDiscount && item.original_price) {
      const origText = formatRupiahDot(item.original_price);
      const origW = fontRegular.widthOfTextAtSize(origText, 9);
      const origX = col2X + (col2W - origW) / 2;
      const origY = cursorY + 2;
      page.drawText(origText, {
        x: origX,
        y: origY,
        size: 9,
        font: fontRegular,
        color: subtleGray,
      });
      page.drawLine({
        start: { x: origX - 1, y: origY + 3.2 },
        end: { x: origX + origW + 1, y: origY + 3.2 },
        thickness: 0.8,
        color: subtleGray,
      });
      drawCenteredInCol(formatRupiahDot(item.price), col2X, col2W, cursorY - 12, fontBold, 10.5);
    } else {
      drawCenteredInCol(formatRupiahDot(item.price), col2X, col2W, cursorY, fontRegular, 11);
    }

    // Column 3: JUMLAH
    drawCenteredInCol(String(item.qty), col3X, col3W, cursorY, fontRegular, 11);

    // Column 4: TOTAL (strikethrough normal line total + final discounted line total when discounted)
    if (hasItemDiscount && item.original_price) {
      const origLineText = formatRupiahDot(item.original_price * item.qty);
      const origLineW = fontRegular.widthOfTextAtSize(origLineText, 9);
      const origLineX = rightEdge - origLineW - 8;
      const origLineY = cursorY + 2;
      page.drawText(origLineText, {
        x: origLineX,
        y: origLineY,
        size: 9,
        font: fontRegular,
        color: subtleGray,
      });
      page.drawLine({
        start: { x: origLineX - 1, y: origLineY + 3.2 },
        end: { x: origLineX + origLineW + 1, y: origLineY + 3.2 },
        thickness: 0.8,
        color: subtleGray,
      });

      const discLineText = formatRupiahDot(item.price * item.qty);
      const discLineW = fontBold.widthOfTextAtSize(discLineText, 10.5);
      page.drawText(discLineText, {
        x: rightEdge - discLineW - 8,
        y: cursorY - 12,
        size: 10.5,
        font: fontBold,
        color: black,
      });
    } else {
      const lineTotalText = formatRupiahDot(item.price * item.qty);
      const lineTotalW = fontRegular.widthOfTextAtSize(lineTotalText, 11);
      page.drawText(lineTotalText, {
        x: rightEdge - lineTotalW - 8,
        y: cursorY,
        size: 11,
        font: fontRegular,
        color: black,
      });
    }

    cursorY -= rowHeight;
  }

  // =========================================================================
  // 4. PAYMENT INFO (left) & SUB TOTAL / DISKON / TOTAL (right)
  // =========================================================================
  const summaryTopY = bodyBottomY - 30;
  const accountName = payment?.accountName || 'Nuh Ibrahim Aditiya';
  const accountNumber = payment?.accountNumber || '108337397851';
  const signerName = payment?.signerName || 'NUH IBRAHIM ADITIYA';

  // Left: PEMBAYARAN
  page.drawText('PEMBAYARAN :', {
    x: marginLeft + 4,
    y: summaryTopY,
    size: 11,
    font: fontRegular,
    color: black,
  });
  page.drawText(sanitizePdfText(`A.N : ${accountName}`), {
    x: marginLeft + 4,
    y: summaryTopY - 16,
    size: 11,
    font: fontRegular,
    color: black,
  });
  page.drawText(sanitizePdfText(`No. Rek : ${accountNumber}`), {
    x: marginLeft + 4,
    y: summaryTopY - 32,
    size: 11,
    font: fontRegular,
    color: black,
  });

  // Right: Totals Table (124pt value column supports large Rupiah amounts + discount text cleanly)
  const labelX = marginLeft + 230;
  const colonX = marginLeft + 308;
  const valX = marginLeft + 318;

  const computedNormalSubtotal = lineItems.reduce(
    (sum, it) =>
      sum +
      (typeof it.original_price === 'number' && it.original_price > it.price
        ? it.original_price
        : it.price) *
        it.qty,
    0
  );
  const computedItemDiscount = Math.max(0, computedNormalSubtotal - order.total);

  const discountVal = Math.max(order.discount || 0, computedItemDiscount);
  const subtotalVal =
    discountVal > 0 ? Math.max(order.subtotal || 0, order.total + discountVal) : order.subtotal > 0 ? order.subtotal : order.total;
  const discountPercent =
    subtotalVal > 0 && discountVal > 0 ? Math.round((discountVal / subtotalVal) * 100) : 0;
  const discountDisplay =
    discountVal > 0
      ? discountPercent > 0
        ? `- ${formatRupiahDot(discountVal, true)} (${discountPercent}%)`
        : `- ${formatRupiahDot(discountVal, true)}`
      : '0%';

  // Row 1: SUB TOTAL
  page.drawText('SUB TOTAL', { x: labelX, y: summaryTopY, size: 11, font: fontRegular, color: black });
  page.drawText(':', { x: colonX, y: summaryTopY, size: 11, font: fontRegular, color: black });
  page.drawText(formatRupiahDot(subtotalVal, true), {
    x: valX,
    y: summaryTopY,
    size: 11,
    font: fontRegular,
    color: black,
  });

  // Row 2: DISKON
  const diskonY = summaryTopY - 22;
  page.drawText('DISKON', { x: labelX, y: diskonY, size: 11, font: fontRegular, color: black });
  page.drawText(':', { x: colonX, y: diskonY, size: 11, font: fontRegular, color: black });
  const diskonTextSize = discountDisplay.length > 22 ? 9.5 : 10.5;
  page.drawText(sanitizePdfText(discountDisplay), {
    x: valX,
    y: diskonY,
    size: diskonTextSize,
    font: fontRegular,
    color: black,
  });

  // Row 3: TOTAL (Bold)
  const totalY = diskonY - 24;
  page.drawText('TOTAL', { x: labelX, y: totalY, size: 11, font: fontBold, color: black });
  page.drawText(':', { x: colonX, y: totalY, size: 11, font: fontBold, color: black });
  page.drawText(formatRupiahDot(order.total, true), {
    x: valX,
    y: totalY,
    size: 11,
    font: fontBold,
    color: black,
  });

  // =========================================================================
  // 5. FOOTER: TERIMAKASIH ATAS TRANSAKSI ANDA (left) + TTD (right)
  // =========================================================================
  const footerY = Math.max(120, totalY - 92);

  // Left centered thank you
  const leftCenterX = marginLeft + 108;
  const ty1 = 'TERIMAKASIH ATAS';
  const ty2 = 'TRANSAKSI ANDA';
  page.drawText(ty1, {
    x: leftCenterX - fontBold.widthOfTextAtSize(ty1, 11) / 2,
    y: footerY,
    size: 11,
    font: fontBold,
    color: black,
  });
  page.drawText(ty2, {
    x: leftCenterX - fontBold.widthOfTextAtSize(ty2, 11) / 2,
    y: footerY - 16,
    size: 11,
    font: fontBold,
    color: black,
  });

  // Right centered TTD & Signer Name
  const rightCenterX = marginLeft + 340;
  const ttdText = 'TTD';
  const signerClean = sanitizePdfText(signerName.toUpperCase());
  page.drawText(ttdText, {
    x: rightCenterX - fontRegular.widthOfTextAtSize(ttdText, 11) / 2,
    y: footerY + 6,
    size: 11,
    font: fontRegular,
    color: black,
  });
  page.drawText(signerClean, {
    x: rightCenterX - fontRegular.widthOfTextAtSize(signerClean, 11) / 2,
    y: footerY - 28,
    size: 11,
    font: fontRegular,
    color: black,
  });

  return pdfDoc.save();
}
