import { formatBearDecimal, formatIdr, formatPaidTimestamp } from './format';

export interface MarketplaceDownloadOrder {
  productName: string;
  productFormat?: string;
  merchantName: string;
  merchantAccount: string;
  paymentCode: string;
  amountBear: number;
  rateIdr: number;
  payerAccount: string | null;
  paidAt: string | null;
  deliveryContent: string;
  benefits?: string[];
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function linkifyDeliveryContent(raw: string): string {
  const escaped = escapeHtml(raw || 'Terima kasih telah membeli produk ini di Dita Shop.');
  return escaped.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#B85B14;font-weight:700;text-decoration:underline;word-break:break-all;">$1</a>',
  );
}

export function downloadMarketplaceDelivery(order: MarketplaceDownloadOrder): string {
  const safeName = escapeHtml(order.productName);
  const safeFormat = escapeHtml(order.productFormat || 'Produk Digital');
  const safeMerchant = escapeHtml(order.merchantName || 'Dita Shop');
  const safeMerchantAcc = escapeHtml(order.merchantAccount || '-');
  const safeCode = escapeHtml(order.paymentCode);
  const safePayer = escapeHtml(order.payerAccount || 'Rekening E-Banking Bear');
  const safeAmount = escapeHtml(formatBearDecimal(order.amountBear));
  const safeIdr = escapeHtml(formatIdr(order.amountBear * (order.rateIdr || 0)));
  const safeDate = escapeHtml(formatPaidTimestamp(order.paidAt));
  const deliveryMarkup = linkifyDeliveryContent(order.deliveryContent);
  const benefits = (order.benefits ?? []).filter(Boolean);

  const benefitsMarkup =
    benefits.length > 0
      ? `
      <div class="box">
        <h2>Apa yang Kamu Dapatkan</h2>
        <ul class="benefits">
          ${benefits.map((b) => `<li><span class="check">✓</span><span>${escapeHtml(b)}</span></li>`).join('')}
        </ul>
      </div>
    `
      : '';

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — Bukti Akses Dita Shop × BearPay</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 18px 56px;
      background: #FDF8F3;
      color: #2A1C16;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .wrap { max-width: 820px; margin: 0 auto; }
    .card {
      background: #FFFFFF;
      border: 1.5px solid #EFE2D5;
      border-radius: 28px;
      padding: 32px;
      box-shadow: 0 20px 44px -26px rgba(42,28,22,0.18);
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      padding-bottom: 20px;
      border-bottom: 1px dashed #E5D4C3;
    }
    .brand { font-family: Georgia, serif; font-size: 24px; font-weight: 700; }
    .tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #EAFBF0;
      color: #15803D;
      border: 1px solid #BBF7D0;
      padding: 7px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
    }
    .btn {
      border: none;
      border-radius: 999px;
      padding: 9px 16px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      background: #2A1C16;
      color: #FDF8F3;
    }
    h1 { font-family: Georgia, serif; font-size: 28px; margin: 22px 0 6px; }
    h2 { font-family: Georgia, serif; font-size: 18px; margin: 0 0 12px; }
    .meta { color: #6E5950; font-size: 14px; margin: 0 0 22px; }
    .delivery {
      background: #FFF9EE;
      border: 1.5px solid #F4B852;
      border-radius: 20px;
      padding: 20px;
      margin-bottom: 22px;
    }
    .delivery-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #8A540C;
      margin-bottom: 8px;
    }
    .delivery-body {
      font-size: 15px;
      line-height: 1.65;
      white-space: pre-wrap;
      word-break: break-word;
      color: #2A1C16;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 12px;
      background: #FDF8F3;
      border-radius: 18px;
      padding: 18px;
    }
    .cell span { display: block; font-size: 11px; color: #8A7267; margin-bottom: 4px; }
    .cell strong { font-size: 14px; font-family: ui-monospace, SFMono-Regular, monospace; }
    .box {
      margin-top: 22px;
      background: #FDF8F3;
      border-radius: 18px;
      padding: 18px 20px;
    }
    .benefits { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
    .benefits li { display: flex; align-items: flex-start; gap: 10px; font-size: 14px; }
    .check {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      border-radius: 999px;
      background: #22C55E;
      color: white;
      font-size: 11px;
      font-weight: 700;
      flex-shrink: 0;
      margin-top: 1px;
    }
    footer {
      text-align: center;
      margin-top: 24px;
      font-size: 12px;
      color: #8A7267;
    }
    @media print {
      .btn { display: none !important; }
      body { background: #FFFFFF; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="head">
        <div>
          <div class="brand">Dita Shop × BearPay</div>
          <div style="font-size:12px;color:#6E5950;margin-top:3px;">Bukti Akses Produk &amp; Sertifikat Lunas Resmi</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="tag">✓ LUNAS TERVERIFIKASI</span>
          <button class="btn" type="button" onclick="window.print()">Cetak / Simpan PDF</button>
        </div>
      </div>

      <h1>${safeName}</h1>
      <p class="meta">Format: <strong>${safeFormat}</strong> · Penjual: <strong>${safeMerchant}</strong></p>

      <div class="delivery">
        <div class="delivery-label">Konten / Link / Akses Produk dari Penjual</div>
        <div class="delivery-body">${deliveryMarkup}</div>
      </div>

      <div class="grid">
        <div class="cell"><span>Kode Pembayaran</span><strong>${safeCode}</strong></div>
        <div class="cell"><span>Dibayar Oleh</span><strong>${safePayer}</strong></div>
        <div class="cell"><span>Nominal Bear</span><strong>${safeAmount}</strong></div>
        <div class="cell"><span>Estimasi Rupiah</span><strong>≈ ${safeIdr}</strong></div>
        <div class="cell"><span>Rekening Penjual</span><strong>${safeMerchantAcc}</strong></div>
        <div class="cell"><span>Waktu Lunas</span><strong>${safeDate}</strong></div>
      </div>

      ${benefitsMarkup}
    </div>
    <footer>Diterbitkan otomatis oleh Dita Shop × E-Banking Bear (BearPay)</footer>
  </div>
</body>
</html>`;

  const slug = order.productName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const cleanCode = order.paymentCode.replace(/[^A-Za-z0-9-_]/g, '');
  const filename = `DitaShop-${slug || 'produk'}-${cleanCode || 'PAID'}.html`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);

  return filename;
}
