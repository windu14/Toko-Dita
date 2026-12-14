import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  createBearInvoice,
  fetchInvoiceById,
  supabase,
  type BearInvoice,
  type ShopProductWithSeller,
  type ShopUser,
} from '../lib/supabase';
import { formatIdr, formatPaidTimestamp } from '../utils/format';
import { downloadMarketplaceDelivery } from '../utils/digitalDownload';
import { DitaKitIcon } from './DitaKitIcon';
import { ProductThumbnail } from './ProductThumbnail';
import { BearPayMark } from './ProductArtwork';
import { BearPrice } from './BearCurrency';

interface BearPayModalProps {
  product: ShopProductWithSeller | null;
  buyerUser: ShopUser | null;
  liveRateIdr: number | null;
  onClose: () => void;
  onPaymentConfirmed: (invoice: BearInvoice) => void;
}

type CheckoutStep = 'select' | 'pending' | 'paid';

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback for restricted iframe clipboard
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

function extractFirstUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s]+/);
  return match ? match[0] : null;
}

export function BearPayModal({
  product,
  buyerUser,
  liveRateIdr,
  onClose,
  onPaymentConfirmed,
}: BearPayModalProps) {
  const [step, setStep] = useState<CheckoutStep>('select');
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<BearInvoice | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedDelivery, setCopiedDelivery] = useState(false);
  const [downloadedFilename, setDownloadedFilename] = useState<string | null>(null);

  const confirmedInvoiceIdRef = useRef<string | null>(null);
  const onPaymentConfirmedRef = useRef(onPaymentConfirmed);
  onPaymentConfirmedRef.current = onPaymentConfirmed;

  useEffect(() => {
    if (product) {
      setStep('select');
      setIsCreating(false);
      setErrorMessage(null);
      setInvoice(null);
      setCopiedCode(false);
      setCopiedDelivery(false);
      setDownloadedFilename(null);
      confirmedInvoiceIdRef.current = null;
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  const markInvoiceAsPaid = useCallback((paidInvoice: BearInvoice) => {
    setInvoice(paidInvoice);
    setStep('paid');
    if (confirmedInvoiceIdRef.current !== paidInvoice.id) {
      confirmedInvoiceIdRef.current = paidInvoice.id;
      onPaymentConfirmedRef.current(paidInvoice);
    }
  }, []);

  // Dual Mechanism: Supabase Realtime + 2.5s Polling while PENDING
  useEffect(() => {
    if (!product || !invoice || step !== 'pending') {
      return;
    }

    let isActive = true;
    const invoiceId = invoice.id;

    const handlePossibleUpdate = (candidate: BearInvoice | null) => {
      if (!isActive || !candidate) return;
      if (String(candidate.status).toUpperCase() === 'PAID') {
        markInvoiceAsPaid(candidate);
      }
    };

    const channel = supabase
      .channel(`bearpay-invoice-${invoiceId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'merchant_invoices',
          filter: `id=eq.${invoiceId}`,
        },
        (payload) => {
          const updated = payload.new as BearInvoice | undefined;
          if (updated) {
            handlePossibleUpdate({
              ...updated,
              amount_bear: Number(updated.amount_bear ?? invoice.amount_bear),
              rate_idr_at_create: Number(updated.rate_idr_at_create ?? invoice.rate_idr_at_create),
            });
          }
        },
      )
      .subscribe();

    const pollInterval = window.setInterval(async () => {
      if (!isActive) return;
      const latest = await fetchInvoiceById(invoiceId);
      handlePossibleUpdate(latest);
    }, 2500);

    return () => {
      isActive = false;
      window.clearInterval(pollInterval);
      void supabase.removeChannel(channel);
    };
  }, [product, invoice, step, markInvoiceAsPaid]);

  const sellerMerchantAccount = product?.seller?.linked_bear_account?.trim().toUpperCase() || '';
  const sellerMerchantName =
    product?.seller?.shop_name || product?.seller?.display_name || 'Dita Shop Seller';

  const handleCreateInvoice = async () => {
    if (!product || !buyerUser || isCreating) return;
    if (!sellerMerchantAccount) {
      setErrorMessage('Penjual produk ini belum menautkan rekening E-Banking Bear.');
      return;
    }

    setIsCreating(true);
    setErrorMessage(null);

    try {
      const created = await createBearInvoice({
        merchantAccount: sellerMerchantAccount,
        merchantName: sellerMerchantName,
        productId: product.id,
        productName: product.title,
        amountBear: product.price_bear,
        buyerShopUserId: buyerUser.id,
      });

      setInvoice(created);
      if (String(created.status).toUpperCase() === 'PAID') {
        markInvoiceAsPaid(created);
      } else {
        setStep('pending');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal membuat tagihan BearPay. Silakan coba kembali.',
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyCode = async () => {
    if (!invoice) return;
    const ok = await copyTextSafe(invoice.payment_code);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    }
  };

  const handleCopyDelivery = async () => {
    if (!product?.delivery_content) return;
    const ok = await copyTextSafe(product.delivery_content);
    if (ok) {
      setCopiedDelivery(true);
      window.setTimeout(() => setCopiedDelivery(false), 2200);
    }
  };

  const handleDownloadProof = () => {
    if (!invoice || !product) return;
    const filename = downloadMarketplaceDelivery({
      productName: invoice.product_name || product.title,
      productFormat: product.product_format,
      merchantName: invoice.merchant_name || sellerMerchantName,
      merchantAccount: invoice.merchant_account || sellerMerchantAccount,
      paymentCode: invoice.payment_code,
      amountBear: invoice.amount_bear,
      rateIdr: invoice.rate_idr_at_create || liveRateIdr || 0,
      payerAccount: invoice.payer_account,
      paidAt: invoice.paid_at,
      deliveryContent: product.delivery_content,
      benefits: product.benefits,
    });
    setDownloadedFilename(filename);
  };

  const activeRate = invoice?.rate_idr_at_create || liveRateIdr || 0;
  const activeBearAmount = invoice?.amount_bear ?? product?.price_bear ?? 0;
  const activeIdrEstimate = activeRate > 0 ? activeBearAmount * activeRate : null;
  const deliveryLink = product?.delivery_content ? extractFirstUrl(product.delivery_content) : null;

  return (
    <AnimatePresence>
      {product && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bearpay-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2A1C16]/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#2A1C16]/10 bg-[#FDF8F3] shadow-[0_28px_80px_-20px_rgba(42,28,22,0.48)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#2A1C16]/8 bg-white/85 px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <DitaKitIcon name={step === 'paid' ? 'PAID_STAMP' : 'QR_BEARPAY'} size={36} />
                <div className="min-w-0">
                  <h2
                    id="bearpay-modal-title"
                    className="font-display truncate text-base font-bold leading-tight text-[#2A1C16] sm:text-lg"
                  >
                    {step === 'select' && 'Checkout BearPay'}
                    {step === 'pending' && 'Pembayaran E-Banking Bear'}
                    {step === 'paid' && 'Pembayaran Berhasil!'}
                  </h2>
                  <p className="truncate text-xs text-[#6E5950]">
                    Tujuan: {sellerMerchantName} ({sellerMerchantAccount || '—'})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup jendela checkout"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDF8F3] text-[#2A1C16] transition-colors hover:bg-[#F3E6D8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
              <AnimatePresence mode="wait">
                {/* STAGE 1: CONFIRM METHOD & CREATE INVOICE */}
                {step === 'select' && (
                  <motion.div
                    key="step-select"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="space-y-4"
                  >
                    {/* Product Summary */}
                    <div className="flex items-center gap-3.5 rounded-2xl border border-[#2A1C16]/8 bg-white p-3">
                      <div className="w-24 shrink-0 sm:w-28">
                        <ProductThumbnail
                          title={product.title}
                          productFormat={product.product_format}
                          thumbnailTheme={product.thumbnail_theme}
                          thumbnailUrl={product.thumbnail_url}
                          priceBear={product.price_bear}
                          originalPriceBear={product.original_price_bear}
                          isUnlimited={product.is_unlimited}
                          stockQty={product.stock_qty}
                          size="compact"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#8B7267]">
                          <span className="truncate">{sellerMerchantName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate text-[#5C483E]">{product.product_format}</span>
                        </div>
                        <h3 className="font-display mt-0.5 truncate text-base font-bold text-[#2A1C16]">
                          {product.title}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <BearPrice amount={product.price_bear} size="md" className="text-lg" />
                          {activeIdrEstimate !== null && (
                            <span className="text-xs text-[#6E5950] tabular-nums">
                              (≈ {formatIdr(activeIdrEstimate)})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Payment Method Card */}
                    <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#F4B852] bg-white p-4 shadow-[0_10px_24px_-16px_rgba(244,184,82,0.75)]">
                      <div className="flex items-center gap-3">
                        <BearPayMark className="h-10 w-10 shrink-0" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#2A1C16]">
                              E-Banking Bear (BearPay)
                            </span>
                            <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 text-[11px] font-bold text-[#7D4F0F]">
                              QR &amp; Kode • Otomatis
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#6E5950]">
                            Dana langsung masuk ke rekening penjual{' '}
                            <span className="font-mono font-bold text-[#2A1C16]">
                              {sellerMerchantAccount}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2A1C16] text-[#F4B852]">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </div>
                    </div>

                    {errorMessage && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-2xl border border-[#F28482]/40 bg-[#FFF1F0] p-3 text-xs text-[#9F3634]"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <div className="rounded-2xl bg-[#F6EDE3]/75 p-4 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#6E5950]">Akun Pembeli</span>
                        <span className="font-bold text-[#2A1C16]">
                          {buyerUser?.display_name} (@{buyerUser?.username})
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-sm">
                        <span className="text-[#6E5950]">Total Bayar</span>
                        <BearPrice amount={product.price_bear} size="sm" />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCreateInvoice}
                      disabled={isCreating}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2A1C16] px-6 py-3 text-sm font-bold text-[#FDF8F3] shadow-sm transition-all hover:bg-[#3E2A22] disabled:opacity-70"
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Membuat Kode &amp; QR BearPay...</span>
                        </>
                      ) : (
                        <>
                          <QrCode className="h-4 w-4" />
                          <span>Buat Kode &amp; QR Pembayaran</span>
                        </>
                      )}
                    </button>
                  </motion.div>
                )}

                {/* STAGE 2: PENDING QR + DUAL REALTIME/POLLING */}
                {step === 'pending' && invoice && (
                  <motion.div
                    key="step-pending"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <div className="flex justify-center">
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#F4B852]/50 bg-[#FFF5DA] px-4 py-1.5 text-xs font-bold text-[#8A540C]">
                        <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F4B852] opacity-80" />
                          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#E59D23]" />
                        </span>
                        <span>Menunggu Pembayaran (PENDING)</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center rounded-3xl border border-[#2A1C16]/8 bg-white p-5 shadow-xs">
                      <div className="rounded-2xl border border-[#2A1C16]/10 bg-white p-4 shadow-[0_8px_24px_-16px_rgba(42,28,22,0.22)]">
                        <QRCodeSVG
                          value={`BEARPAY:${invoice.payment_code}`}
                          size={200}
                          bgColor="#FFFFFF"
                          fgColor="#2A1C16"
                          level="M"
                        />
                      </div>

                      <p className="mt-2.5 text-[11px] font-medium text-[#8B7267]">
                        Scan QR melalui aplikasi E-Banking Bear
                      </p>

                      <div className="mt-3.5 flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-[#2A1C16]/20 bg-[#FDF8F3] px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#6E5950]">Kode Pembayaran</p>
                          <p className="font-mono text-2xl font-bold tracking-wider text-[#2A1C16] select-all">
                            {invoice.payment_code}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                            copiedCode
                              ? 'bg-[#22C55E] text-white'
                              : 'bg-[#2A1C16] text-[#FDF8F3] hover:bg-[#3E2A22]'
                          }`}
                        >
                          {copiedCode ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Tersalin!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Salin Kode</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 rounded-2xl border border-[#2A1C16]/8 bg-white p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6E5950]">Total Tagihan</span>
                        <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <BearPrice amount={invoice.amount_bear} size="sm" />
                          {activeIdrEstimate !== null && (
                            <span className="font-sans text-xs font-medium text-[#6E5950] tabular-nums">
                              (≈ {formatIdr(activeIdrEstimate)})
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 border-t border-[#2A1C16]/6 pt-2">
                        <span className="text-[#6E5950]">Rekening Penjual</span>
                        <span className="font-semibold text-[#2A1C16]">
                          {invoice.merchant_name} (
                          <span className="font-mono">{invoice.merchant_account}</span>)
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#F6EDE3]/80 p-3.5 text-xs text-[#59463E]">
                      <p className="font-bold text-[#2A1C16]">Panduan Cepat:</p>
                      <p className="mt-1">
                        1. Buka E-Banking Bear · 2. Pilih Bayar QR / Masukkan Kode · 3. Konfirmasi PIN 6 Digit
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 rounded-full border border-[#F4B852]/35 bg-white px-4 py-2.5 text-xs font-medium text-[#6E5950]">
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#D9962B]" />
                      <span>Menunggu konfirmasi otomatis dari E-Banking Bear...</span>
                    </div>
                  </motion.div>
                )}

                {/* STAGE 3: PAID + DELIVERY CONTENT + DOWNLOAD */}
                {step === 'paid' && invoice && (
                  <motion.div
                    key="step-paid"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4 text-center"
                  >
                    <div className="flex flex-col items-center">
                      <motion.div
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                      >
                        <DitaKitIcon name="PAID_STAMP" size={76} className="rounded-3xl shadow-sm" />
                      </motion.div>
                      <h3 className="font-display mt-3 text-2xl font-bold text-[#2A1C16]">
                        Pembayaran Berhasil!
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6E5950]">
                        Produk sudah tersimpan di tab <strong>Koleksi Saya</strong>.
                      </p>
                    </div>

                    {/* Seller's Delivery Content Box */}
                    <div className="rounded-2xl border-2 border-[#F4B852]/60 bg-[#FFFBF2] p-4 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold tracking-wide text-[#8A540C] uppercase">
                          Akses / Konten Produk dari Penjual
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyDelivery}
                          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#2A1C16] shadow-2xs hover:bg-[#FFF0CC]"
                        >
                          {copiedDelivery ? (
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

                      <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-white p-3 text-xs leading-relaxed font-medium text-[#2A1C16]">
                        {product.delivery_content || 'Pembayaran terverifikasi lunas.'}
                      </p>

                      {deliveryLink && (
                        <a
                          href={deliveryLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#B85B14] underline underline-offset-2"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Buka Tautan Produk</span>
                        </a>
                      )}
                    </div>

                    {/* Receipt Details */}
                    <div className="space-y-2 rounded-2xl border border-[#22C55E]/25 bg-white p-4 text-left text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6E5950]">Kode Bayar</span>
                        <span className="font-mono font-bold text-[#2A1C16]">
                          {invoice.payment_code}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[#2A1C16]/6 pt-2">
                        <span className="text-[#6E5950]">Dibayar Oleh</span>
                        <span className="font-mono font-semibold text-[#2A1C16]">
                          {invoice.payer_account || 'E-Banking Bear'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[#2A1C16]/6 pt-2">
                        <span className="text-[#6E5950]">Nominal</span>
                        <BearPrice amount={invoice.amount_bear} size="xs" className="text-[#15803D]" />
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[#2A1C16]/6 pt-2">
                        <span className="text-[#6E5950]">Waktu Lunas</span>
                        <span className="font-medium text-[#2A1C16]">
                          {formatPaidTimestamp(invoice.paid_at)}
                        </span>
                      </div>
                    </div>

                    {/* Download Button */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={handleDownloadProof}
                        className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full bg-[#22C55E] px-6 py-3 text-sm font-bold text-white shadow-[0_14px_30px_-12px_rgba(34,197,94,0.75)] transition-all hover:bg-[#1BA84F]"
                      >
                        <DitaKitIcon name="INSTANT_DL" size={24} className="rounded-lg" />
                        <span>Download Produk / Bukti Akses</span>
                      </button>

                      {downloadedFilename && (
                        <p className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#15803D]">
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                          <span className="truncate">Terunduh: {downloadedFilename}</span>
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#2A1C16]/12 bg-white px-4 py-2 text-xs font-bold text-[#2A1C16] hover:bg-[#F5ECE2]"
                      >
                        Kembali ke Dita Shop
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
