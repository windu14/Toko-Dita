import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  createShopProduct,
  updateShopProduct,
  type ShopProduct,
  type ShopProductWithSeller,
  type ShopUser,
} from '../lib/supabase';
import {
  calculateDiscountPercent,
  PRODUCT_FORMATS,
  THUMBNAIL_THEME_LIST,
  type ThumbnailThemeKey,
} from '../data/themes';
import { formatIdr } from '../utils/format';
import { DitaKitIcon } from './DitaKitIcon';
import { ProductCard } from './ProductCard';
import { BearCurrencyIcon } from './BearCurrency';

interface ProductEditorModalProps {
  isOpen: boolean;
  editingProduct: ShopProduct | null;
  seller: ShopUser;
  rateIdr: number | null;
  onClose: () => void;
  onSaved: (saved: ShopProduct) => void;
}

export function ProductEditorModal({
  isOpen,
  editingProduct,
  seller,
  rateIdr,
  onClose,
  onSaved,
}: ProductEditorModalProps) {
  const [title, setTitle] = useState('');
  const [productFormat, setProductFormat] = useState<string>(PRODUCT_FORMATS[0]);
  const [description, setDescription] = useState('');
  const [benefits, setBenefits] = useState<string[]>([]);
  const [benefitDraft, setBenefitDraft] = useState('');
  const [priceBear, setPriceBear] = useState<string>('15');
  const [enablePromo, setEnablePromo] = useState(false);
  const [originalPriceBear, setOriginalPriceBear] = useState<string>('25');
  const [isUnlimited, setIsUnlimited] = useState(true);
  const [stockQty, setStockQty] = useState<string>('10');
  const [thumbnailTheme, setThumbnailTheme] = useState<ThumbnailThemeKey>('warm_cream');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [deliveryContent, setDeliveryContent] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'form' | 'preview'>('form');
  const formScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setBenefitDraft('');
    setMobilePane('form');

    if (editingProduct) {
      setTitle(editingProduct.title);
      setProductFormat(editingProduct.product_format || PRODUCT_FORMATS[0]);
      setDescription(editingProduct.description);
      setBenefits(editingProduct.benefits ?? []);
      setPriceBear(String(editingProduct.price_bear));
      const hasPromo =
        editingProduct.original_price_bear !== null &&
        editingProduct.original_price_bear > editingProduct.price_bear;
      setEnablePromo(hasPromo);
      setOriginalPriceBear(
        hasPromo && editingProduct.original_price_bear
          ? String(editingProduct.original_price_bear)
          : String(Math.round(editingProduct.price_bear * 1.4)),
      );
      setIsUnlimited(editingProduct.is_unlimited);
      setStockQty(editingProduct.stock_qty !== null ? String(editingProduct.stock_qty) : '10');
      setThumbnailTheme((editingProduct.thumbnail_theme as ThumbnailThemeKey) || 'warm_cream');
      setThumbnailUrl(editingProduct.thumbnail_url ?? '');
      setDeliveryContent(editingProduct.delivery_content ?? '');
    } else {
      setTitle('');
      setProductFormat(PRODUCT_FORMATS[0]);
      setDescription('');
      setBenefits(['Akses instan setelah pembayaran BearPay lunas', 'File resolusi tajam siap pakai']);
      setPriceBear('15');
      setEnablePromo(false);
      setOriginalPriceBear('25');
      setIsUnlimited(true);
      setStockQty('10');
      setThumbnailTheme('warm_cream');
      setThumbnailUrl('');
      setDeliveryContent('');
    }
  }, [isOpen, editingProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const parsedPrice = Math.max(0, Number(priceBear) || 0);
  const parsedOriginal = enablePromo ? Math.max(0, Number(originalPriceBear) || 0) : null;
  const parsedStock = isUnlimited ? null : Math.max(0, Math.floor(Number(stockQty) || 0));
  const discountPct = calculateDiscountPercent(parsedPrice, parsedOriginal);

  const handleAddBenefit = () => {
    const clean = benefitDraft.trim();
    if (!clean) return;
    setBenefits((prev) => [...prev, clean]);
    setBenefitDraft('');
  };

  const handleRemoveBenefit = (idx: number) => {
    setBenefits((prev) => prev.filter((_, i) => i !== idx));
  };

  const showValidationError = (message: string) => {
    setErrorMsg(message);
    setMobilePane('form');
    formScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      showValidationError('Nama produk wajib diisi.');
      return;
    }
    if (!description.trim()) {
      showValidationError('Deskripsi lengkap produk wajib diisi.');
      return;
    }
    if (parsedPrice <= 0) {
      showValidationError('Harga jual Bear harus lebih besar dari 0.');
      return;
    }
    if (enablePromo && (!parsedOriginal || parsedOriginal <= parsedPrice)) {
      showValidationError(
        'Harga coret (harga asli) harus lebih besar daripada harga jual, atau matikan toggle Harga Coret.',
      );
      return;
    }
    if (!isUnlimited && (parsedStock === null || parsedStock < 0)) {
      showValidationError('Masukkan jumlah stok terbatas yang valid.');
      return;
    }

    const finalDeliveryContent =
      deliveryContent.trim() ||
      `Terima kasih telah memesan "${title.trim()}" di ${seller.shop_name || seller.display_name}! Pembayaran BearPay Anda sudah lunas terverifikasi.`;

    setIsSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        product_format: productFormat,
        benefits,
        price_bear: parsedPrice,
        original_price_bear: enablePromo ? parsedOriginal : null,
        is_unlimited: isUnlimited,
        stock_qty: isUnlimited ? null : parsedStock,
        thumbnail_theme: thumbnailTheme,
        thumbnail_url: thumbnailUrl.trim() || null,
        delivery_content: finalDeliveryContent,
      };

      const saved = editingProduct
        ? await updateShopProduct(editingProduct.id, seller.id, payload)
        : await createShopProduct(seller.id, { ...payload, is_active: true });

      onSaved(saved);
      onClose();
    } catch (err) {
      showValidationError(
        err instanceof Error ? err.message : 'Gagal menyimpan produk ke database.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewProduct: ShopProductWithSeller = {
    id: editingProduct?.id ?? 'preview',
    seller_id: seller.id,
    title: title || 'Preset Lightroom Warm Aesthetic',
    description:
      description || 'Koleksi preset hangat bergaya butik dengan warna creamy alami siap pakai.',
    product_format: productFormat,
    benefits: benefits.length > 0 ? benefits : ['File siap pakai', 'Instant download'],
    price_bear: parsedPrice || 15,
    original_price_bear: enablePromo && parsedOriginal && parsedOriginal > parsedPrice ? parsedOriginal : null,
    is_unlimited: isUnlimited,
    stock_qty: parsedStock,
    thumbnail_theme: thumbnailTheme,
    thumbnail_url: thumbnailUrl.trim() || null,
    delivery_content: deliveryContent,
    is_active: true,
    sold_count: editingProduct?.sold_count ?? 0,
    created_at: new Date().toISOString(),
    seller: {
      id: seller.id,
      display_name: seller.display_name,
      username: seller.username,
      shop_name: seller.shop_name,
      linked_bear_account: seller.linked_bear_account,
    },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-editor-title"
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
            className="relative z-10 flex h-[92dvh] max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#2A1C16]/10 bg-[#FDF8F3] shadow-[0_32px_84px_-24px_rgba(42,28,22,0.5)] lg:h-[88dvh] lg:max-h-[820px]"
          >
            {/* Pinned Modal Header */}
            <div className="shrink-0 border-b border-[#2A1C16]/8 bg-white/95 px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <DitaKitIcon name="ADD_PRODUCT" size={36} />
                  <div className="min-w-0">
                    <h2
                      id="product-editor-title"
                      className="font-display truncate text-base font-bold text-[#2A1C16] sm:text-xl"
                    >
                      {editingProduct ? 'Edit Produk Toko' : 'Tambah Produk Baru'}
                    </h2>
                    <p className="truncate text-[11px] text-[#6E5950] sm:text-xs">
                      Atur tampilan, harga promo, stok, dan konten download pasca-lunas.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup editor produk"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDF8F3] text-[#2A1C16] hover:bg-[#EFE2D5]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Mobile / Tablet Pane Switcher (< lg) */}
              <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-[#2A1C16]/8 bg-[#FDF8F3] p-1 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobilePane('form')}
                  className={`rounded-xl py-1.5 text-xs font-bold transition-colors ${
                    mobilePane === 'form'
                      ? 'bg-[#2A1C16] text-[#FDF8F3] shadow-2xs'
                      : 'text-[#6E5950]'
                  }`}
                >
                  Isi Form Produk
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePane('preview')}
                  className={`rounded-xl py-1.5 text-xs font-bold transition-colors ${
                    mobilePane === 'preview'
                      ? 'bg-[#2A1C16] text-[#FDF8F3] shadow-2xs'
                      : 'text-[#6E5950]'
                  }`}
                >
                  Live Preview Kartu
                </button>
              </div>
            </div>

            {/* Form Container: Scrollable Split Panes + Pinned Bottom Action Bar */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1.25fr_0.95fr]">
                {/* Left Column: Independent Scrollable Form Controls */}
                <div
                  ref={formScrollRef}
                  className={`min-h-0 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6 ${
                    mobilePane === 'form' ? 'block' : 'hidden lg:block'
                  }`}
                >
                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl border border-[#F28482]/40 bg-[#FFF1F0] p-3 text-xs text-[#9F3634]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* 1. Thumbnail Theme + Optional URL */}
                <div className="rounded-2xl border border-[#2A1C16]/8 bg-white p-4">
                  <div className="flex items-center gap-2">
                    <DitaKitIcon name="THUMB_THEME" size={26} />
                    <span className="text-xs font-bold text-[#2A1C16]">
                      1. Tema Thumbnail Polos Estetik
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {THUMBNAIL_THEME_LIST.map((theme) => {
                      const active = thumbnailTheme === theme.key;
                      return (
                        <button
                          key={theme.key}
                          type="button"
                          onClick={() => setThumbnailTheme(theme.key)}
                          className={`flex items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-left text-xs font-semibold transition-all ${
                            active
                              ? 'border-[#2A1C16] bg-[#FDF8F3] text-[#2A1C16]'
                              : 'border-[#2A1C16]/8 bg-white text-[#6E5950] hover:border-[#2A1C16]/25'
                          }`}
                        >
                          <span
                            className="h-5 w-5 shrink-0 rounded-full border border-black/10"
                            style={{ backgroundColor: theme.swatch }}
                          />
                          <span className="truncate">{theme.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3">
                    <label className="mb-1 block text-[11px] font-semibold text-[#6E5950]">
                      URL Gambar Thumbnail Sendiri (Opsional — kosongkan untuk pakai tema polos di atas)
                    </label>
                    <input
                      type="url"
                      value={thumbnailUrl}
                      onChange={(e) => setThumbnailUrl(e.target.value)}
                      placeholder="https://contoh.com/gambar-produk.jpg"
                      className="w-full rounded-xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-3 py-2 text-xs text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2. Title & 3. Format */}
                <div className="space-y-4 rounded-2xl border border-[#2A1C16]/8 bg-white p-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#2A1C16]">
                      2. Nama Produk
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="mis. Preset Lightroom Warm Aesthetic"
                      className="w-full rounded-xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-3.5 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <DitaKitIcon name="PRODUCT_FORMAT" size={24} />
                      <label className="text-xs font-bold text-[#2A1C16]">3. Bentuk Produk</label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRODUCT_FORMATS.map((fmt) => {
                        const active = productFormat === fmt;
                        return (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setProductFormat(fmt)}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                              active
                                ? 'bg-[#2A1C16] text-[#FDF8F3]'
                                : 'bg-[#FDF8F3] text-[#5C483E] hover:bg-[#F3E7DA]'
                            }`}
                          >
                            {fmt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Description */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#2A1C16]">
                      4. Deskripsi Lengkap
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Jelaskan keunikan produk, cara pemakaian, dan siapa yang cocok membelinya..."
                      className="w-full rounded-xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-3.5 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 5. Dynamic "Apa yang Didapat" List */}
                <div className="rounded-2xl border border-[#2A1C16]/8 bg-white p-4">
                  <div className="flex items-center gap-2">
                    <DitaKitIcon name="BENEFIT_LIST" size={26} />
                    <div>
                      <span className="block text-xs font-bold text-[#2A1C16]">
                        5. Daftar "Apa yang Didapat"
                      </span>
                      <span className="text-[11px] text-[#6E5950]">
                        Ketik poin benefit lalu tekan Enter atau klik + Tambah
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={benefitDraft}
                      onChange={(e) => setBenefitDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddBenefit();
                        }
                      }}
                      placeholder="contoh: 10 Wallpaper 4K bebas watermark"
                      className="min-w-0 flex-1 rounded-xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-3 py-2 text-xs text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddBenefit}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2A1C16] px-3.5 py-2 text-xs font-bold text-[#FDF8F3] hover:bg-[#3E2A22]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>

                  {benefits.length > 0 && (
                    <ul className="mt-3 space-y-1.5">
                      {benefits.map((item, idx) => (
                        <li
                          key={`${item}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#FDF8F3] px-3 py-2 text-xs text-[#2A1C16]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-white">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                            <span className="truncate font-medium">{item}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveBenefit(idx)}
                            aria-label={`Hapus poin ${item}`}
                            className="shrink-0 rounded-lg p-1 text-[#A84240] hover:bg-[#FDEBEA]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* 6. Pricing & Strikethrough Promo Gimmick */}
                <div className="rounded-2xl border border-[#2A1C16]/8 bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <DitaKitIcon name="PROMO_TAG" size={26} />
                      <span className="text-xs font-bold text-[#2A1C16]">
                        6. Harga Jual &amp; Promo Harga Coret
                      </span>
                    </div>
                    {discountPct !== null && (
                      <span className="rounded-full bg-[#DE6866] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        HEMAT {discountPct}%
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#2A1C16]">
                        Harga Jual (Bear)
                      </label>
                      <div className="relative">
                        <BearCurrencyIcon
                          size={20}
                          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={priceBear}
                          onChange={(e) => setPriceBear(e.target.value)}
                          className="w-full rounded-xl border border-[#2A1C16]/15 bg-[#FDF8F3] py-2.5 pr-3.5 pl-9 font-mono text-sm font-bold text-[#2A1C16] focus:border-[#F4B852] focus:outline-none"
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-[#6E5950] tabular-nums">
                        {rateIdr !== null
                          ? `Estimasi ≈ ${formatIdr(parsedPrice * rateIdr)}`
                          : 'Memuat kurs live...'}
                      </p>
                    </div>

                    <div className="flex flex-col justify-between">
                      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#2A1C16]/10 bg-[#FDF8F3] px-3 py-2.5">
                        <span className="text-xs font-semibold text-[#2A1C16]">
                          Aktifkan Harga Coret (Promo)
                        </span>
                        <input
                          type="checkbox"
                          checked={enablePromo}
                          onChange={(e) => setEnablePromo(e.target.checked)}
                          className="h-4 w-4 accent-[#DE6866]"
                        />
                      </label>

                      {enablePromo && (
                        <div className="mt-2">
                          <label className="mb-1 block text-[11px] font-semibold text-[#6E5950]">
                            Harga Coret / Harga Asli (Harus &gt; Harga Jual)
                          </label>
                          <div className="relative">
                            <BearCurrencyIcon
                              size={18}
                              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 opacity-80"
                            />
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              required={enablePromo}
                              value={originalPriceBear}
                              onChange={(e) => setOriginalPriceBear(e.target.value)}
                              className="w-full rounded-xl border border-[#F28482]/40 bg-[#FFF5F5] py-2 pr-3 pl-9 font-mono text-sm font-bold text-[#9F3634] focus:border-[#DE6866] focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 7. Stock / Qty Settings */}
                <div className="rounded-2xl border border-[#2A1C16]/8 bg-white p-4">
                  <span className="block text-xs font-bold text-[#2A1C16]">
                    7. Pengaturan Stok Produk
                  </span>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsUnlimited(true)}
                      className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left transition-all ${
                        isUnlimited
                          ? 'border-[#22C55E] bg-[#F2FCF6]'
                          : 'border-[#2A1C16]/10 bg-white hover:border-[#2A1C16]/25'
                      }`}
                    >
                      <DitaKitIcon name="STOCK_UNLIMITED" size={28} />
                      <div>
                        <span className="block text-xs font-bold text-[#2A1C16]">Tanpa Batas</span>
                        <span className="text-[11px] text-[#6E5950]">Unlimited Qty</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsUnlimited(false)}
                      className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left transition-all ${
                        !isUnlimited
                          ? 'border-[#F28482] bg-[#FFF4F3]'
                          : 'border-[#2A1C16]/10 bg-white hover:border-[#2A1C16]/25'
                      }`}
                    >
                      <DitaKitIcon name="STOCK_LIMITED" size={28} />
                      <div>
                        <span className="block text-xs font-bold text-[#2A1C16]">Terbatas</span>
                        <span className="text-[11px] text-[#6E5950]">Limited Qty</span>
                      </div>
                    </button>
                  </div>

                  {!isUnlimited && (
                    <div className="mt-3">
                      <label className="mb-1 block text-xs font-semibold text-[#2A1C16]">
                        Jumlah Stok Tersedia
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required={!isUnlimited}
                        value={stockQty}
                        onChange={(e) => setStockQty(e.target.value)}
                        className="w-36 rounded-xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-3.5 py-2 font-mono text-sm font-bold text-[#2A1C16] focus:border-[#F4B852] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* 8. Post-Payment Delivery Content */}
                <div className="rounded-2xl border border-[#F4B852]/40 bg-[#FFFDF9] p-4">
                  <div className="flex items-center gap-2">
                    <DitaKitIcon name="INSTANT_DL" size={26} />
                    <div>
                      <label className="block text-xs font-bold text-[#2A1C16]">
                        8. Konten / Link / Pesan Pasca-Lunas{' '}
                        <span className="font-normal text-[#8B7267]">(Opsional untuk Jasa)</span>
                      </label>
                      <span className="text-[11px] text-[#6E5950]">
                        Otomatis tampil &amp; bisa diunduh pembeli tepat setelah BearPay status PAID.
                      </span>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={deliveryContent}
                    onChange={(e) => setDeliveryContent(e.target.value)}
                    placeholder="Contoh: Link Google Drive: https://drive.google.com/... atau instruksi hubungi WA penjual untuk Jasa"
                    className="mt-2.5 w-full rounded-xl border border-[#2A1C16]/15 bg-white px-3.5 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                  />
                </div>
              </div>

                {/* Right Column: Independent Scrollable Live Preview Panel */}
                <div
                  className={`min-h-0 overflow-y-auto border-[#2A1C16]/8 bg-[#F6EDE3]/65 p-4 sm:p-6 lg:border-l ${
                    mobilePane === 'preview' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wide text-[#2A1C16]">
                      Live Preview Kartu Pembeli
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#6E5950]">
                      Real-Time
                    </span>
                  </div>

                  <div className="mx-auto max-w-sm">
                    <ProductCard product={previewProduct} rateIdr={rateIdr} isPreview />
                  </div>

                  <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-[#2A1C16]/8 bg-white/90 p-3.5 text-xs text-[#6E5950]">
                    <p className="font-semibold text-[#2A1C16]">Rekening Penerima Produk Ini:</p>
                    <p className="mt-1 font-mono font-bold text-[#15803D]">
                      {seller.linked_bear_account || 'Belum ditautkan (tautkan di Pengaturan)'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pinned Bottom Action Footer — Always visible & never clipped on PC or Mobile */}
              <div className="shrink-0 border-t border-[#2A1C16]/10 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
                {errorMsg && (
                  <div
                    role="alert"
                    className="mb-2.5 flex items-center gap-2 rounded-2xl border border-[#F28482]/45 bg-[#FFF1F0] px-3 py-2 text-xs font-semibold text-[#9F3634]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="hidden min-w-0 items-center gap-2 text-xs text-[#6E5950] lg:flex">
                    <span>Rekening Penerima:</span>
                    <span className="truncate rounded-full bg-[#EAFBF0] px-2.5 py-0.5 font-mono font-bold text-[#15803D]">
                      {seller.linked_bear_account || 'Belum ditautkan'}
                    </span>
                  </div>

                  <div className="grid w-full grid-cols-[auto_1fr] items-center gap-2 sm:flex sm:w-auto sm:flex-row">
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#2A1C16]/15 bg-[#FDF8F3] px-4 py-2 text-xs font-bold text-[#5C483E] transition-colors hover:bg-[#F3E6D8] sm:px-5"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#2A1C16] px-4 py-2.5 text-xs font-bold text-[#FDF8F3] shadow-sm transition-all hover:bg-[#3E2A22] active:scale-[0.99] disabled:opacity-65 sm:px-6 sm:text-sm whitespace-nowrap"
                    >
                      {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span className="truncate">
                        {editingProduct
                          ? 'Simpan Perubahan'
                          : 'Simpan & Publikasikan'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
