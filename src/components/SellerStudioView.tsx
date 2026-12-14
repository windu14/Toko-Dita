import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  deleteShopProduct,
  fetchSellerInvoices,
  fetchSellerProducts,
  toggleShopProductActive,
  updateShopUserProfile,
  verifyBearAccount,
  type BearAccount,
  type BearInvoice,
  type ShopProduct,
  type ShopUser,
} from '../lib/supabase';
import { calculateDiscountPercent } from '../data/themes';
import { formatIdr, formatPaidTimestamp } from '../utils/format';
import { DitaKitIcon } from './DitaKitIcon';
import { ProductThumbnail } from './ProductThumbnail';
import { ProductEditorModal } from './ProductEditorModal';
import { BearPrice } from './BearCurrency';

interface SellerStudioViewProps {
  currentUser: ShopUser | null;
  rateIdr: number | null;
  onOpenAuth: (tab?: 'login' | 'register' | 'settings', banner?: string) => void;
  onUserUpdated: (user: ShopUser) => void;
  onProductsMutated: () => void;
  onGoToShop: () => void;
}

export function SellerStudioView({
  currentUser,
  rateIdr,
  onOpenAuth,
  onUserUpdated,
  onProductsMutated,
  onGoToShop,
}: SellerStudioViewProps) {
  const [sellerProducts, setSellerProducts] = useState<ShopProduct[]>([]);
  const [invoices, setInvoices] = useState<BearInvoice[]>([]);
  const [linkedAccount, setLinkedAccount] = useState<BearAccount | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);

  // Quick seller activation state (when current user is BUYER)
  const [quickShopName, setQuickShopName] = useState('');
  const [quickBearAccount, setQuickBearAccount] = useState('');
  const [quickVerified, setQuickVerified] = useState<BearAccount | null>(null);
  const [quickVerifyErr, setQuickVerifyErr] = useState<string | null>(null);
  const [isCheckingQuick, setIsCheckingQuick] = useState(false);
  const [isActivatingSeller, setIsActivatingSeller] = useState(false);

  // Editor & deletion state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ShopProduct | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const loadStudioData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'SELLER') return;
    setIsLoadingData(true);
    try {
      const [prods, invs, acc] = await Promise.all([
        fetchSellerProducts(currentUser.id),
        currentUser.linked_bear_account
          ? fetchSellerInvoices(currentUser.linked_bear_account)
          : Promise.resolve([]),
        currentUser.linked_bear_account
          ? verifyBearAccount(currentUser.linked_bear_account).catch(() => null)
          : Promise.resolve(null),
      ]);
      setSellerProducts(prods);
      setInvoices(invs);
      setLinkedAccount(acc);
    } finally {
      setIsLoadingData(false);
    }
  }, [currentUser]);

  useEffect(() => {
    void loadStudioData();
  }, [loadStudioData]);

  const handleRefreshBalance = async () => {
    if (!currentUser?.linked_bear_account) return;
    setIsRefreshingBalance(true);
    try {
      const [acc, invs] = await Promise.all([
        verifyBearAccount(currentUser.linked_bear_account).catch(() => null),
        fetchSellerInvoices(currentUser.linked_bear_account),
      ]);
      setLinkedAccount(acc);
      setInvoices(invs);
    } finally {
      setIsRefreshingBalance(false);
    }
  };

  // Guest Gate
  if (!currentUser) {
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-[#2A1C16]/10 bg-white p-8 text-center shadow-[0_18px_40px_-26px_rgba(42,28,22,0.2)]">
        <div className="mx-auto flex justify-center">
          <DitaKitIcon name="SELLER_STUDIO" size={64} className="rounded-2xl shadow-xs" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-[#2A1C16]">
          Mulai Jualan di Seller Studio
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#6E5950]">
          Masuk atau daftar akun Dita Shop untuk membuka tokomu, menautkan rekening E-Banking Bear,
          dan menerima pembayaran BearPay otomatis.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAuth('register', 'Daftar sebagai Penjual untuk langsung membuka toko di Dita Shop.')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#2A1C16] px-6 py-2.5 text-sm font-bold text-[#FDF8F3] hover:bg-[#3E2A22]"
          >
            <span>Daftar &amp; Buka Toko</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('login', 'Masuk ke akun Dita Shop untuk mengakses Seller Studio.')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2A1C16]/15 bg-[#FDF8F3] px-6 py-2.5 text-sm font-bold text-[#2A1C16] hover:bg-[#F4E8DA]"
          >
            <span>Sudah Punya Akun</span>
          </button>
        </div>
      </section>
    );
  }

  // Buyer -> Quick Seller Upgrade Panel
  if (currentUser.role !== 'SELLER') {
    const handleCheckQuickBear = async () => {
      const clean = quickBearAccount.trim().toUpperCase();
      if (!clean) {
        setQuickVerifyErr('Masukkan nomor rekening Bear Anda (contoh: BR-DITA-0001).');
        return;
      }
      setIsCheckingQuick(true);
      setQuickVerifyErr(null);
      setQuickVerified(null);
      try {
        const found = await verifyBearAccount(clean);
        if (!found) {
          setQuickVerifyErr(`Nomor rekening "${clean}" tidak ditemukan di E-Banking Bear.`);
        } else {
          setQuickBearAccount(found.account_number);
          setQuickVerified(found);
        }
      } catch (err) {
        setQuickVerifyErr(err instanceof Error ? err.message : 'Gagal memeriksa rekening.');
      } finally {
        setIsCheckingQuick(false);
      }
    };

    const handleActivateSeller = async (e: React.FormEvent) => {
      e.preventDefault();
      setQuickVerifyErr(null);
      if (!quickShopName.trim()) {
        setQuickVerifyErr('Isi Nama Toko Anda terlebih dahulu.');
        return;
      }

      const cleanBear = quickBearAccount.trim().toUpperCase();
      setIsActivatingSeller(true);
      try {
        if (cleanBear) {
          const acc = await verifyBearAccount(cleanBear);
          if (!acc) {
            setQuickVerifyErr(`Nomor rekening "${cleanBear}" tidak valid di E-Banking Bear.`);
            setIsActivatingSeller(false);
            return;
          }
        }
        const updated = await updateShopUserProfile(currentUser.id, {
          display_name: currentUser.display_name,
          role: 'SELLER',
          shop_name: quickShopName.trim(),
          linked_bear_account: cleanBear || currentUser.linked_bear_account,
        });
        onUserUpdated(updated);
      } catch (err) {
        setQuickVerifyErr(err instanceof Error ? err.message : 'Gagal mengaktifkan mode Penjual.');
      } finally {
        setIsActivatingSeller(false);
      }
    };

    return (
      <section className="mx-auto max-w-xl rounded-3xl border border-[#F4B852]/40 bg-white p-6 shadow-[0_18px_40px_-26px_rgba(42,28,22,0.2)] sm:p-8">
        <div className="flex items-center gap-3.5">
          <DitaKitIcon name="SELLER_STUDIO" size={52} className="rounded-2xl" />
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2A1C16]">
              Aktivasi Cepat Mode Penjual
            </h2>
            <p className="text-xs text-[#6E5950]">
              Akun <strong>@{currentUser.username}</strong> saat ini berperan sebagai Pembeli. Aktifkan toko sekarang tanpa buat akun baru!
            </p>
          </div>
        </div>

        <form onSubmit={handleActivateSeller} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#2A1C16]">Nama Toko Anda</label>
            <input
              type="text"
              required
              value={quickShopName}
              onChange={(e) => setQuickShopName(e.target.value)}
              placeholder={`contoh: ${currentUser.display_name} Studio`}
              className="w-full rounded-2xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-4 py-2.5 text-sm text-[#2A1C16] focus:border-[#F4B852] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#2A1C16]">
              Tautkan Rekening E-Banking Bear (Penerima Pembayaran)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={quickBearAccount}
                onChange={(e) => {
                  setQuickBearAccount(e.target.value.toUpperCase());
                  setQuickVerified(null);
                  setQuickVerifyErr(null);
                }}
                placeholder="BR-XXXX-XXXX"
                className="min-w-0 flex-1 rounded-2xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-4 py-2.5 font-mono text-xs font-bold uppercase focus:border-[#F4B852] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCheckQuickBear}
                disabled={isCheckingQuick}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-[#F4B852] px-4 py-2 text-xs font-bold text-[#2A1C16] hover:bg-[#E7A83B] disabled:opacity-65"
              >
                {isCheckingQuick ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>Cek Rekening</span>
              </button>
            </div>

            {quickVerified && (
              <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#22C55E]/30 bg-[#EAFBF0] px-3 py-2 text-xs font-semibold text-[#15803D]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Terhubung ke: {quickVerified.full_name} (@{quickVerified.username})
                </span>
              </div>
            )}

            {quickVerifyErr && (
              <p className="mt-2 text-xs font-medium text-[#B84341]">{quickVerifyErr}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isActivatingSeller}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2A1C16] px-6 py-3 text-sm font-bold text-[#FDF8F3] hover:bg-[#3E2A22] disabled:opacity-65"
          >
            {isActivatingSeller && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Aktifkan Seller Studio Sekarang</span>
          </button>
        </form>
      </section>
    );
  }

  // Seller Studio Dashboard Calculations
  const paidInvoices = invoices.filter((inv) => String(inv.status).toUpperCase() === 'PAID');
  const totalRevenueBear = paidInvoices.reduce((acc, inv) => acc + inv.amount_bear, 0);
  const activeProductsCount = sellerProducts.filter((p) => p.is_active).length;

  const handleToggleActive = async (product: ShopProduct) => {
    setBusyProductId(product.id);
    try {
      await toggleShopProductActive(product.id, currentUser.id, !product.is_active);
      setSellerProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: !p.is_active } : p)),
      );
      onProductsMutated();
    } finally {
      setBusyProductId(null);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setBusyProductId(productId);
    try {
      await deleteShopProduct(productId, currentUser.id);
      setSellerProducts((prev) => prev.filter((p) => p.id !== productId));
      setConfirmDeleteId(null);
      onProductsMutated();
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Publish Success Banner */}
      {publishNotice && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-[#22C55E]/35 bg-[#EAFBF0] p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-center gap-2.5 text-xs font-bold text-[#15803D] sm:text-sm">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <span>{publishNotice}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoToShop}
              className="rounded-full bg-[#15803D] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#116831]"
            >
              Lihat di Etalase
            </button>
            <button
              type="button"
              onClick={() => setPublishNotice(null)}
              className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#5C483E]"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Warning Banner when Bear Account not linked yet */}
      {!currentUser.linked_bear_account && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-[#F4B852] bg-[#FFF6DC] p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B87410]" />
            <div>
              <p className="text-sm font-bold text-[#6E4409]">
                Rekening E-Banking Bear belum ditautkan!
              </p>
              <p className="text-xs text-[#875817]">
                Tautkan rekening Bear (BR-XXXX-XXXX) sekarang agar pembeli bisa langsung melakukan checkout BearPay pada produk Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuth('settings')}
            className="shrink-0 rounded-full bg-[#2A1C16] px-4 py-2 text-xs font-bold text-[#FDF8F3] hover:bg-[#3E2A22]"
          >
            Tautkan Rekening
          </button>
        </div>
      )}

      {/* A. 3 Bento Summary Cards */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Bento 1: Linked Bear Bank Account + Live Balance */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#F4B852]/35 bg-white p-5 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.2)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <DitaKitIcon name="LINKED_BANK" size={42} className="rounded-2xl" />
              <div>
                <p className="text-xs font-semibold text-[#6E5950]">Rekening Penerima Otomatis</p>
                <p className="font-mono text-base font-bold text-[#2A1C16]">
                  {currentUser.linked_bear_account || 'Belum Ditautkan'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefreshBalance}
              disabled={isRefreshingBalance || !currentUser.linked_bear_account}
              aria-label="Segarkan saldo rekening Bear"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FDF8F3] text-[#2A1C16] hover:bg-[#F4B852]/30 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingBalance ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="mt-4 rounded-2xl bg-[#FDF8F3] p-3.5">
            {linkedAccount ? (
              <>
                <p className="text-[11px] font-medium text-[#6E5950]">
                  Saldo Live · <strong className="text-[#2A1C16]">{linkedAccount.full_name}</strong>{' '}
                  (@{linkedAccount.username})
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                  <BearPrice amount={linkedAccount.balance} size="xl" />
                  {rateIdr !== null && (
                    <span className="text-xs font-medium text-[#6E5950] tabular-nums">
                      ≈ {formatIdr(linkedAccount.balance * rateIdr)}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#8A7267]">
                {currentUser.linked_bear_account
                  ? 'Rekening tidak ditemukan di tabel accounts.'
                  : 'Tautkan rekening Bear agar saldo live tampil di sini.'}
              </p>
            )}
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-[#7A6155]">
              Toko: {currentUser.shop_name || currentUser.display_name}
            </span>
            <button
              type="button"
              onClick={() => onOpenAuth('settings')}
              className="shrink-0 rounded-full border border-[#2A1C16]/12 bg-[#FDF8F3] px-3.5 py-1.5 text-xs font-bold text-[#2A1C16] hover:bg-[#F2E5D7]"
            >
              Ubah Rekening
            </button>
          </div>
        </div>

        {/* Bento 2: Total Penjualan & Pendapatan */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#2A1C16]/8 bg-white p-5 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.2)]">
          <div className="flex items-center gap-3">
            <DitaKitIcon name="SELLER_REVENUE" size={42} className="rounded-2xl" />
            <div>
              <p className="text-xs font-semibold text-[#6E5950]">Total Penjualan &amp; Pendapatan</p>
              <p className="text-xs font-bold text-[#15803D]">{paidInvoices.length} Transaksi Lunas</p>
            </div>
          </div>

          <div className="mt-4">
            <BearPrice amount={totalRevenueBear} size="2xl" className="tracking-tight" />
            <p className="mt-1 text-xs font-medium text-[#6E5950] tabular-nums">
              {rateIdr !== null
                ? `≈ ${formatIdr(totalRevenueBear * rateIdr)} (kurs live)`
                : 'Menghitung estimasi Rupiah...'}
            </p>
          </div>

          <p className="mt-4 border-t border-[#2A1C16]/8 pt-3 text-[11px] text-[#8B7267]">
            Dihitung otomatis dari tagihan BearPay berstatus <strong className="text-[#15803D]">PAID</strong>.
          </p>
        </div>

        {/* Bento 3: Produk Aktif + Tambah Produk Baru */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#F28482]/30 bg-gradient-to-br from-[#FFF9F4] via-white to-[#FFF1EE] p-5 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.2)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <DitaKitIcon name="ADD_PRODUCT" size={42} className="rounded-2xl" />
              <div>
                <p className="text-xs font-semibold text-[#6E5950]">Produk Aktif di Etalase</p>
                <p className="font-mono text-2xl font-bold text-[#2A1C16] tabular-nums">
                  {activeProductsCount}{' '}
                  <span className="font-sans text-xs font-medium text-[#6E5950]">
                    / {sellerProducts.length} total
                  </span>
                </p>
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#6E5950]">
            Buat produk baru dengan tema thumbnail estetik, harga coret promo, dan link download otomatis.
          </p>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setIsEditorOpen(true);
            }}
            className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2A1C16] px-5 py-2.5 text-sm font-bold text-[#FDF8F3] shadow-sm transition-all hover:bg-[#3E2A22] active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Produk Baru</span>
          </button>
        </div>
      </section>

      {/* C1. Daftar Produk Saya */}
      <section className="rounded-3xl border border-[#2A1C16]/8 bg-white p-5 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.18)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A1C16]/8 pb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#2A1C16]">Daftar Produk Saya</h3>
            <p className="text-xs text-[#6E5950]">
              Kelola harga, promo coret, stok, atau nonaktifkan produk kapan saja.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setIsEditorOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F4B852] px-4 py-2 text-xs font-bold text-[#2A1C16] hover:bg-[#E7A83B]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Produk Baru</span>
          </button>
        </div>

        {isLoadingData ? (
          <div className="flex items-center justify-center py-12 text-sm text-[#6E5950]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Memuat produk toko Anda...
          </div>
        ) : sellerProducts.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto flex justify-center">
              <DitaKitIcon name="ADD_PRODUCT" size={56} className="rounded-2xl" />
            </div>
            <p className="font-display mt-3 text-lg font-bold text-[#2A1C16]">
              Belum ada produk di tokomu
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#6E5950]">
              Klik tombol Tambah Produk Baru untuk langsung mempublikasikan produk pertama ke etalase Dita Shop.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {sellerProducts.map((prod) => {
              const discountPct = calculateDiscountPercent(prod.price_bear, prod.original_price_bear);
              const isBusy = busyProductId === prod.id;
              return (
                <div
                  key={prod.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-3.5 transition-all sm:flex-row ${
                    prod.is_active
                      ? 'border-[#2A1C16]/10 bg-[#FDF8F3]/60'
                      : 'border-dashed border-[#2A1C16]/20 bg-[#F4ECE4]/60 opacity-75'
                  }`}
                >
                  <div className="w-full shrink-0 sm:w-36">
                    <ProductThumbnail
                      title={prod.title}
                      productFormat={prod.product_format}
                      thumbnailTheme={prod.thumbnail_theme}
                      thumbnailUrl={prod.thumbnail_url}
                      priceBear={prod.price_bear}
                      originalPriceBear={prod.original_price_bear}
                      isUnlimited={prod.is_unlimited}
                      stockQty={prod.stock_qty}
                      size="compact"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display truncate text-base font-bold text-[#2A1C16]">
                          {prod.title}
                        </h4>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            prod.is_active
                              ? 'bg-[#EAFBF0] text-[#15803D]'
                              : 'bg-[#ECE3DC] text-[#6E5950]'
                          }`}
                        >
                          {prod.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#6E5950]">
                        <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-[#5C483E] ring-1 ring-[#2A1C16]/8">
                          {prod.product_format}
                        </span>
                        {discountPct !== null && (
                          <span className="rounded-full bg-[#DE6866] px-2 py-0.5 text-[10px] font-bold text-white">
                            HEMAT {discountPct}%
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            prod.is_unlimited
                              ? 'bg-[#EAFBF0] text-[#15803D]'
                              : (prod.stock_qty ?? 0) <= 0
                                ? 'bg-[#2A1C16] text-white'
                                : 'bg-[#FFF2EE] text-[#B84341]'
                          }`}
                        >
                          {prod.is_unlimited
                            ? 'Unlimited'
                            : (prod.stock_qty ?? 0) <= 0
                              ? 'Habis'
                              : `Sisa ${prod.stock_qty}`}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <BearPrice amount={prod.price_bear} size="md" />
                        {discountPct !== null && prod.original_price_bear && (
                          <BearPrice amount={prod.original_price_bear} size="xs" crossedOut />
                        )}
                        <span className="text-[11px] text-[#8B7267]">
                          · Terjual {prod.sold_count}×
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingProduct(prod);
                          setIsEditorOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#2A1C16]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#2A1C16] hover:bg-[#FFF3DC]"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleActive(prod)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#2A1C16]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#2A1C16] hover:bg-[#FDF8F3]"
                      >
                        {prod.is_active ? (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>Nonaktifkan</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>Aktifkan</span>
                          </>
                        )}
                      </button>

                      {confirmDeleteId === prod.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteProduct(prod.id)}
                            className="rounded-full bg-[#DE6866] px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#6E5950]"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(prod.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFF1F0] px-3 py-1.5 text-[11px] font-bold text-[#B84341] hover:bg-[#FDE2E0]"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* C2. Pesanan Masuk Terakhir */}
      <section className="rounded-3xl border border-[#2A1C16]/8 bg-white p-5 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.18)] sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-[#2A1C16]/8 pb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#2A1C16]">Pesanan Masuk Terakhir</h3>
            <p className="text-xs text-[#6E5950]">
              Riwayat tagihan BearPay menuju rekening{' '}
              <span className="font-mono font-semibold text-[#2A1C16]">
                {currentUser.linked_bear_account || '-'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadStudioData()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2A1C16]/12 bg-[#FDF8F3] px-3.5 py-1.5 text-xs font-bold text-[#2A1C16] hover:bg-[#F3E7DA]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {invoices.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#8B7267]">
            Belum ada pesanan masuk ke rekening Bear Anda.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#2A1C16]/8 text-[#8B7267]">
                  <th className="pb-2.5 font-semibold">Kode Bayar</th>
                  <th className="pb-2.5 font-semibold">Produk</th>
                  <th className="pb-2.5 font-semibold">Pembayar</th>
                  <th className="pb-2.5 font-semibold">Nominal</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                  <th className="pb-2.5 font-semibold">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A1C16]/6">
                {invoices.map((inv) => {
                  const isPaid = String(inv.status).toUpperCase() === 'PAID';
                  return (
                    <tr key={inv.id} className="hover:bg-[#FDF8F3]/60">
                      <td className="py-3 font-mono font-bold text-[#2A1C16]">
                        {inv.payment_code}
                      </td>
                      <td className="max-w-[200px] truncate py-3 font-semibold text-[#2A1C16]">
                        {inv.product_name}
                      </td>
                      <td className="py-3 font-mono text-[#6E5950]">
                        {inv.payer_account || '—'}
                      </td>
                      <td className="py-3">
                        <BearPrice amount={inv.amount_bear} size="xs" />
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isPaid
                              ? 'bg-[#EAFBF0] text-[#15803D]'
                              : 'bg-[#FFF5DA] text-[#8A540C]'
                          }`}
                        >
                          {isPaid ? 'PAID' : inv.status}
                        </span>
                      </td>
                      <td className="py-3 text-[#6E5950] tabular-nums">
                        {formatPaidTimestamp(inv.paid_at || inv.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Product Add/Edit Modal */}
      <ProductEditorModal
        isOpen={isEditorOpen}
        editingProduct={editingProduct}
        seller={currentUser}
        rateIdr={rateIdr}
        onClose={() => setIsEditorOpen(false)}
        onSaved={(saved) => {
          setSellerProducts((prev) => {
            const exists = prev.some((p) => p.id === saved.id);
            if (exists) {
              return prev.map((p) => (p.id === saved.id ? saved : p));
            }
            return [saved, ...prev];
          });
          setPublishNotice(`Produk "${saved.title}" berhasil disimpan & tampil di Etalase Belanja!`);
          void loadStudioData();
          onProductsMutated();
        }}
      />
    </div>
  );
}
