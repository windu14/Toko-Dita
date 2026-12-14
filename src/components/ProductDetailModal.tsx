import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, ShieldCheck, Store, X } from 'lucide-react';
import type { ShopProductWithSeller } from '../lib/supabase';
import { calculateDiscountPercent } from '../data/themes';
import { formatIdr } from '../utils/format';
import { DitaKitIcon } from './DitaKitIcon';
import { ProductThumbnail } from './ProductThumbnail';
import { BearPrice } from './BearCurrency';

interface ProductDetailModalProps {
  product: ShopProductWithSeller | null;
  currentUserId?: string | null;
  rateIdr: number | null;
  onClose: () => void;
  onProceedToBuy: (product: ShopProductWithSeller) => void;
}

export function ProductDetailModal({
  product,
  currentUserId,
  rateIdr,
  onClose,
  onProceedToBuy,
}: ProductDetailModalProps) {
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const isOutOfStock = product ? !product.is_unlimited && (product.stock_qty ?? 0) <= 0 : false;
  const sellerBearAccount = product?.seller?.linked_bear_account ?? null;
  const sellerShopName =
    product?.seller?.shop_name || product?.seller?.display_name || 'Penjual Dita Shop';
  const discountPct = product
    ? calculateDiscountPercent(product.price_bear, product.original_price_bear)
    : null;
  const estimatedIdr = product && rateIdr !== null ? product.price_bear * rateIdr : null;
  const cannotBuyReason = isOutOfStock
    ? 'Maaf, stok produk ini sudah habis.'
    : !sellerBearAccount
      ? 'Penjual belum menautkan rekening E-Banking Bear sehingga produk belum dapat dibeli.'
      : null;

  return (
    <AnimatePresence>
      {product && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-detail-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2A1C16]/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#2A1C16]/10 bg-[#FDF8F3] shadow-[0_30px_84px_-22px_rgba(42,28,22,0.5)]"
          >
            {/* Top Bar */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#2A1C16]/8 bg-white/90 px-4 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-[#6E5950]">
                <Store className="h-4 w-4 shrink-0 text-[#DE6866]" />
                <span className="truncate font-bold text-[#2A1C16]">{sellerShopName}</span>
                {sellerBearAccount && (
                  <span className="hidden items-center gap-1 rounded-full bg-[#EAFBF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#15803D] sm:inline-flex">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {sellerBearAccount}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup detail produk"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FDF8F3] text-[#2A1C16] hover:bg-[#EFE2D5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              <ProductThumbnail
                title={product.title}
                productFormat={product.product_format}
                thumbnailTheme={product.thumbnail_theme}
                thumbnailUrl={product.thumbnail_url}
                priceBear={product.price_bear}
                originalPriceBear={product.original_price_bear}
                isUnlimited={product.is_unlimited}
                stockQty={product.stock_qty}
                size="detail"
              />

              <div>
                <h2
                  id="product-detail-title"
                  className="font-display text-2xl leading-tight font-bold text-[#2A1C16] sm:text-3xl"
                >
                  {product.title}
                </h2>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#5C483E]">
                  {product.description}
                </p>
              </div>

              {/* Seller & Verified Bear Account Info Card */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2A1C16]/8 bg-white p-3.5">
                <div className="flex items-center gap-2.5">
                  <DitaKitIcon name="LINKED_BANK" size={34} />
                  <div>
                    <p className="text-[11px] font-medium text-[#6E5950]">
                      Dana langsung diteruskan ke penjual
                    </p>
                    <p className="text-xs font-bold text-[#2A1C16]">
                      {sellerShopName}{' '}
                      {sellerBearAccount && (
                        <span className="font-mono text-[#15803D]">({sellerBearAccount})</span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="text-right text-[11px] font-semibold text-[#6E5950]">
                  <span>Terjual {product.sold_count}×</span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {product.is_unlimited
                      ? 'Stok Tanpa Batas'
                      : `Sisa Stok: ${product.stock_qty ?? 0}`}
                  </span>
                </div>
              </div>

              {/* Complete "Apa yang Kamu Dapat" Checklist */}
              {product.benefits.length > 0 && (
                <div className="rounded-2xl border border-[#2A1C16]/8 bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <DitaKitIcon name="BENEFIT_LIST" size={30} />
                    <h3 className="font-display text-base font-bold text-[#2A1C16]">
                      Apa yang Kamu Dapat
                    </h3>
                  </div>

                  <ul className="mt-3 space-y-2">
                    {product.benefits.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-start gap-2.5 text-sm text-[#3E2D26]"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAFBF0] text-[#15803D]">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {currentUserId && product.seller_id === currentUserId && (
                <div className="rounded-2xl border border-[#F4B852]/40 bg-[#FFF8E6] p-3 text-xs text-[#7D4F0F]">
                  Ini adalah produk dari toko Anda sendiri. Transaksi lunas dari pembeli akan masuk ke{' '}
                  <strong>Seller Studio → Pesanan Masuk Terakhir</strong>, bukan ke Koleksi Saya.
                </div>
              )}

              {cannotBuyReason && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#F4B852]/60 bg-[#FFF6DF] p-3.5 text-xs font-medium text-[#804E0D]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{cannotBuyReason}</span>
                </div>
              )}
            </div>

            {/* Sticky Bottom Purchase Bar */}
            <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#2A1C16]/10 bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <div>
                {discountPct !== null && product.original_price_bear !== null && (
                  <div className="flex items-center gap-2">
                    <BearPrice amount={product.original_price_bear} size="xs" crossedOut />
                    <span className="rounded-full bg-[#DE6866] px-2 py-0.5 text-[10px] font-bold text-white">
                      HEMAT {discountPct}%
                    </span>
                  </div>
                )}

                <div className="mt-0.5">
                  <BearPrice amount={product.price_bear} size="xl" />
                </div>

                {estimatedIdr !== null && (
                  <p className="text-xs font-medium text-[#6E5950] tabular-nums">
                    ≈ {formatIdr(estimatedIdr)} (kurs live Bear)
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={Boolean(cannotBuyReason)}
                onClick={() => onProceedToBuy(product)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2.5 rounded-full bg-[#2A1C16] px-6 py-3 text-sm font-bold text-[#FDF8F3] shadow-sm transition-all hover:bg-[#3E2A22] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#DDD1C6] disabled:text-[#8A756A]"
              >
                <DitaKitIcon name="QR_BEARPAY" size={24} className="rounded-lg" />
                <span>{isOutOfStock ? 'Stok Habis' : 'Beli via E-Banking Bear'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
