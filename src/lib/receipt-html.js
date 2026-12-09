import { formatIdr, formatDateTimeId } from './format';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildReceiptHtml({ invoice, settings }) {
  const storeName = settings?.store_name || 'VersePhone Store';
  const storeAddress = settings?.store_address || '';
  const storePhone = settings?.store_phone || '';
  const footer = settings?.receipt_footer || 'Terima kasih telah berbelanja.';
  const widthMm = Number(settings?.receipt_width_mm) === 80 ? 80 : 58;
  const price = formatIdr(invoice?.produk?.hargaIdr || 0);

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="utf-8" />
      <style>
        @page { margin: 4mm; }
        body {
          font-family: monospace;
          width: ${widthMm === 80 ? '280px' : '210px'};
          margin: 0 auto;
          font-size: 11px;
          color: #0f172a;
        }
        .center { text-align: center; }
        .bold { font-weight: bold; }
        .line { border-top: 1px dashed #64748b; margin: 8px 0; }
        .row { display: flex; justify-content: space-between; margin: 3px 0; gap: 6px; }
        .muted { color: #475569; font-size: 10px; }
      </style>
    </head>
    <body>
      <div class="center">
        <div class="bold" style="font-size:13px;">${escapeHtml(storeName)}</div>
        ${storeAddress ? `<div class="muted">${escapeHtml(storeAddress)}</div>` : ''}
        ${storePhone ? `<div class="muted">Telp: ${escapeHtml(storePhone)}</div>` : ''}
      </div>
      <div class="line"></div>
      <div class="row"><span>Kode</span><span class="bold">${escapeHtml(invoice.kode_transaksi)}</span></div>
      <div class="row"><span>Waktu</span><span>${escapeHtml(formatDateTimeId(invoice.pembayaran?.waktu_pembayaran))}</span></div>
      <div class="row"><span>Pelanggan</span><span>${escapeHtml(invoice.pelanggan?.nama)}</span></div>
      <div class="row"><span>Status</span><span class="bold">${escapeHtml(invoice.status)}</span></div>
      <div class="line"></div>
      <div class="bold">${escapeHtml(invoice.produk?.nama || 'Produk')}</div>
      <div class="row muted">
        <span>1 x ${escapeHtml(price)}</span>
        <span class="bold" style="color:#0f172a;">${escapeHtml(price)}</span>
      </div>
      <div class="line"></div>
      <div class="row bold" style="font-size:13px;">
        <span>TOTAL</span>
        <span>${escapeHtml(price)}</span>
      </div>
      <div class="line"></div>
      <div class="center muted">${escapeHtml(footer)}</div>
    </body>
    </html>
  `;
}

export function buildInvoiceA4Html({ invoice, settings }) {
  const storeName = settings?.store_name || 'VersePhone Store';
  const storeAddress = settings?.store_address || '';
  const storePhone = settings?.store_phone || '';
  const price = formatIdr(invoice?.produk?.hargaIdr || 0);

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; font-size: 13px; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
        .title { font-size: 22px; font-weight: 700; color: #2563eb; margin: 0; }
        .meta { display: flex; justify-content: space-between; margin-bottom: 24px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
        th { background: #f1f5f9; text-align: left; padding: 10px; border-bottom: 1px solid #cbd5e1; }
        td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
        .right { text-align: right; }
        .total-box { text-align: right; font-size: 16px; font-weight: 700; }
        .resi { border: 1px dashed #94a3b8; border-radius: 6px; padding: 10px; margin-bottom: 20px; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1 class="title">${escapeHtml(storeName)}</h1>
          <div>${escapeHtml(storeAddress)}</div>
          <div>${escapeHtml(storePhone)}</div>
        </div>
        <div class="right">
          <div style="font-size:18px;font-weight:700;">INVOICE</div>
          <div>${escapeHtml(invoice.kode_transaksi)}</div>
          <div>Status: <strong>${escapeHtml(invoice.status)}</strong></div>
        </div>
      </div>
      <div class="meta">
        <div>
          <div style="color:#64748b;font-size:11px;">DITAGIHKAN KEPADA</div>
          <div style="font-weight:700;margin-top:4px;">${escapeHtml(invoice.pelanggan?.nama)}</div>
          <div>${escapeHtml(invoice.pelanggan?.kontak)}</div>
          <div>${escapeHtml(invoice.pelanggan?.alamat)}</div>
        </div>
        <div class="right">
          <div style="color:#64748b;font-size:11px;">WAKTU TRANSAKSI</div>
          <div style="margin-top:4px;">${escapeHtml(formatDateTimeId(invoice.pembayaran?.waktu_pembayaran))}</div>
        </div>
      </div>
      ${invoice.resi ? `<div class="resi">Nomor Resi Pengiriman: <strong>${escapeHtml(invoice.resi)}</strong></div>` : ''}
      <table>
        <thead>
          <tr>
            <th>Produk</th>
            <th>Spesifikasi</th>
            <th class="right">Qty</th>
            <th class="right">Harga</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${escapeHtml(invoice.produk?.nama || '-')}</strong></td>
            <td>${escapeHtml([invoice.produk?.RAM ? `${invoice.produk.RAM}GB` : null, invoice.produk?.ROM, invoice.produk?.warna].filter(Boolean).join(' / '))}</td>
            <td class="right">1</td>
            <td class="right">${escapeHtml(price)}</td>
          </tr>
        </tbody>
      </table>
      ${invoice.produk?.diskon ? `<div class="total-box" style="font-size:13px;font-weight:400;color:#475569;">Diskon voucher: -${escapeHtml(formatIdr(invoice.produk.diskon))}</div>` : ''}
      <div class="total-box">Total Tagihan: ${escapeHtml(price)}</div>
    </body>
    </html>
  `;
}

export function buildReportPdfHtml({ summary, items, periodLabel }) {
  const rowsHtml = items
    .map(
      (r, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(r.kode_transaksi)}</td>
        <td>${escapeHtml(formatDateTimeId(r.waktu_pembayaran))}</td>
        <td>${escapeHtml(r.pembeli)}</td>
        <td>${escapeHtml(r.nama_produk)}</td>
        <td>${escapeHtml(r.status)}</td>
        <td class="right">${escapeHtml(formatIdr(r.hargaIdr))}</td>
      </tr>`
    )
    .join('');

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, sans-serif; color: #0f172a; padding: 24px; font-size: 11px; }
        h1 { margin: 0 0 4px 0; font-size: 18px; }
        .sub { color: #475569; margin-bottom: 16px; }
        .summary { display: flex; gap: 12px; margin-bottom: 16px; }
        .box { flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; }
        .box-label { color: #64748b; font-size: 10px; }
        .box-val { font-size: 14px; font-weight: 700; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #2563eb; color: #ffffff; text-align: left; padding: 6px; font-size: 10px; }
        td { padding: 6px; border-bottom: 1px solid #e2e8f0; }
        .right { text-align: right; }
      </style>
    </head>
    <body>
      <h1>Laporan Penjualan VersePhone</h1>
      <div class="sub">Periode: ${escapeHtml(periodLabel)}</div>
      <div class="summary">
        <div class="box"><div class="box-label">Total Transaksi</div><div class="box-val">${summary.totalTransactions}</div></div>
        <div class="box"><div class="box-label">Pesanan Dibayar</div><div class="box-val">${summary.paidCount}</div></div>
        <div class="box"><div class="box-label">Pendapatan Bersih</div><div class="box-val">${escapeHtml(formatIdr(summary.netRevenue))}</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>No</th><th>Kode</th><th>Waktu</th><th>Pelanggan</th><th>Produk</th><th>Status</th><th class="right">Nilai</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body>
    </html>
  `;
}
