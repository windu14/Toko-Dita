import { useState } from 'react';
import { Check, Copy, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import type { BuyerCollectionItem, ShopUser } from '../lib/supabase';
import { formatPaidTimestamp } from '../utils/format';
import { downloadMarketplaceDelivery } from '../utils/digitalDownload';
import { DitaKitIcon } from './DitaKitIcon';
import { ProductThumbnail } from './ProductThumbnail';
import { BearPrice } from './BearCurrency';

interface BuyerCollectionViewProps {
  currentUser: ShopUser | null;
  items: BuyerCollectionItem[];
  isLoading: boolean;
  rateIdr: number | null;
  onRefresh: () => void;
  onOpenAuth: (tab?: 'login' | 'register' | 'settings', banner?: string) => void;
  onBrowseShop: () => void;
}

function extractFirstUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s]+/);
  return match ? match[0] : null;
}

export function BuyerCollectionView({
  currentUser,
  items,
  isLoading,
  rateIdr,
  onRefresh,
  onOpenAuth,
  onBrowseShop,
}: BuyerCollectionViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-[#2A1C16]/10 bg-white p-8 text-center shadow-[0_18px_40px_-26px_rgba(42,28,22,0.2)]">
        <div className="mx-auto flex justify-center">
          <DitaKitIcon name="INSTANT_DL" size={64} className="rounded-2xl shadow-xs" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-[#2A1C16]">
          Koleksi Produk Digital Anda
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#6E5950]">
          Masuk ke akun Dita Shop untuk melihat seluruh produk yang sudah Anda bayar via BearPay dan mengunduh ulang kapan saja.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAuth('login', 'Masuk untuk mengakses seluruh koleksi produk yang sudah Anda beli.')}
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#2A1C16] px-6 py-2.5 text-sm font-bold text-[#FDF8F3] hover:bg-[#3E2A22]"
          >
            Masuk Akun
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#2A1C16]/15 bg-[#FDF8F3] px-6 py-2.5 text-sm font-bold text-[#2A1C16] hover:bg-[#F3E7DA]"
          >
            Daftar Baru
          </button>
        </div>
      </section>
    );
  }

  const handleCopyContent = async (invoiceId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(invoiceId);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleRedownload = (item: BuyerCollectionItem) => {
    downloadMarketplaceDelivery({
      productName: item.invoice.product_name,
      productFormat: item.product?.product_format ?? 'Produk Digital',
      merchantName: item.invoice.merchant_name,
      merchantAccount: item.invoice.merchant_account,
      paymentCode: item.invoice.payment_code,
      amountBear: item.invoice.amount_bear,
      rateIdr: item.invoice.rate_idr_at_create || rateIdr || 0,
      payerAccount: item.invoice.payer_account,
      paidAt: item.invoice.paid_at,
      deliveryContent:
        item.product?.delivery_content ||
        `Bukti pembelian lunas untuk ${item.invoice.product_name} (${item.invoice.payment_code}).`,
      benefits: item.product?.benefits,
    });
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#2A1C16]/8 bg-white px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <DitaKitIcon name="INSTANT_DL" size={40} className="rounded-2xl" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#2A1C16] sm:text-xl">
              Koleksi Saya ({items.length})
            </h2>
            <p className="text-xs text-[#6E5950]">
              Produk yang dibeli <strong>@{currentUser.username}</strong> dari penjual lain di Dita Shop
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2A1C16]/12 bg-[#FDF8F3] px-3.5 py-2 text-xs font-bold text-[#2A1C16] hover:bg-[#F3E7DA]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-sm text-[#6E5950]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Memuat koleksi produk Anda...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#2A1C16]/15 bg-white/80 p-8 text-center sm:p-10">
          <div className="mx-auto flex justify-center">
            <DitaKitIcon name="BUYER_BAG" size={56} className="rounded-2xl" />
          </div>
          <h3 className="font-display mt-3 text-xl font-bold text-[#2A1C16]">
            Belum ada produk yang kamu beli
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#6E5950]">
            Produk dari penjual lain yang kamu beli via E-Banking Bear akan otomatis tersimpan di sini. (Pesanan masuk untuk produk tokomu sendiri ada di tab Seller Studio).
          </p>
          <button
            type="button"
            onClick={onBrowseShop}
            className="mt-5 inline-flex min-h-[42px] items-center rounded-full bg-[#2A1C16] px-6 py-2 text-xs font-bold text-[#FDF8F3] hover:bg-[#3E2A22]"
          >
            Jelajahi Etalase Belanja
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 sm:gap-5">
          {items.map((item) => {
            const deliveryText = item.product?.delivery_content ?? '';
            const url = deliveryText ? extractFirstUrl(deliveryText) : null;
            return (
              <article
                key={item.invoice.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#2A1C16]/8 bg-white p-4 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.2)]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="w-full shrink-0 sm:w-28">
                    <ProductThumbnail
                      title={item.invoice.product_name}
                      productFormat={item.product?.product_format ?? 'Digital File'}
                      thumbnailTheme={item.product?.thumbnail_theme ?? 'sage_mint'}
                      thumbnailUrl={item.product?.thumbnail_url}
                      priceBear={item.invoice.amount_bear}
                      isUnlimited={true}
                      stockQty={null}
                      size="compact"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#15803D]">
                        <DitaKitIcon name="PAID_STAMP" size={16} className="rounded-md" />
                        LUNAS · {item.invoice.payment_code}
                      </span>
                      {item.product?.product_format && (
                        <span className="rounded-full bg-[#FDF8F3] px-2 py-0.5 text-[10px] font-semibold text-[#6E5950]">
                          {item.product.product_format}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display mt-1 truncate text-lg font-bold text-[#2A1C16]">
                      {item.invoice.product_name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6E5950]">
                      Toko: <strong className="text-[#2A1C16]">{item.invoice.merchant_name}</strong>
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                      <BearPrice amount={item.invoice.amount_bear} size="sm" />
                      <span className="text-[#8B7267]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-normal text-[#8B7267]">
                        {formatPaidTimestamp(item.invoice.paid_at)}
                      </span>
                    </div>
                  </div>
                </div>

                {deliveryText && (
                  <div className="mt-3.5 rounded-2xl border border-[#F4B852]/40 bg-[#FFFBF2] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#8A540C]">
                        Konten / Link Akses Produk
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyContent(item.invoice.id, deliveryText)}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#2A1C16] shadow-2xs"
                      >
                        {copiedId === item.invoice.id ? (
                          <>
                            <Check className="h-3 w-3 text-[#22C55E]" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#2A1C16]">
                      {deliveryText}
                    </p>
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#B85B14] underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Buka Tautan</span>
                      </a>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#2A1C16]/8 pt-3">
                  <button
                    type="button"
                    onClick={() => handleRedownload(item)}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full bg-[#22C55E] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1BA84F]"
                  >
                    <DitaKitIcon name="INSTANT_DL" size={20} className="rounded-md" />
                    <span>Download Produk / Bukti Akses</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
