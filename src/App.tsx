import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Store } from 'lucide-react';
import {
  fetchActiveMarketplaceProducts,
  fetchBuyerCollection,
  fetchEconomySnapshot,
  fetchShopUserById,
  type BearInvoice,
  type BuyerCollectionItem,
  type EconomySnapshot,
  type ShopProductWithSeller,
  type ShopUser,
} from './lib/supabase';
import { PRODUCT_FORMATS } from './data/themes';
import { formatIdr } from './utils/format';
import { clearStoredSession, loadStoredSession, saveStoredSession } from './utils/storage';
import { Navbar, type ActiveTab } from './components/Navbar';
import { DitaKitIcon } from './components/DitaKitIcon';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { BearPayModal } from './components/BearPayModal';
import { AuthAccountModal, type AuthModalInitialTab } from './components/AuthAccountModal';
import { SellerStudioView } from './components/SellerStudioView';
import { BuyerCollectionView } from './components/BuyerCollectionView';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');

  // Economy live rate state
  const [snapshot, setSnapshot] = useState<EconomySnapshot | null>(null);
  const [isLoadingRate, setIsLoadingRate] = useState(true);
  const [rateError, setRateError] = useState<string | null>(null);

  // Auth & current user session state
  const [currentUser, setCurrentUser] = useState<ShopUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<AuthModalInitialTab>('login');
  const [authBanner, setAuthBanner] = useState<string | null>(null);

  // Storefront products & filters
  const [products, setProducts] = useState<ShopProductWithSeller[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<string>('Semua');

  // Buyer Collection ("Koleksi Saya")
  const [collectionItems, setCollectionItems] = useState<BuyerCollectionItem[]>([]);
  const [isLoadingCollection, setIsLoadingCollection] = useState(false);

  // Active modals for buyer flow
  const [detailProduct, setDetailProduct] = useState<ShopProductWithSeller | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<ShopProductWithSeller | null>(null);
  const [pendingBuyAfterAuth, setPendingBuyAfterAuth] = useState<ShopProductWithSeller | null>(null);

  const loadLiveRate = useCallback(async () => {
    setIsLoadingRate(true);
    setRateError(null);
    try {
      const data = await fetchEconomySnapshot();
      setSnapshot(data);
    } catch (err) {
      setRateError(err instanceof Error ? err.message : 'Gagal memuat kurs Bear.');
    } finally {
      setIsLoadingRate(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setIsLoadingProducts(true);
    setProductsError(null);
    try {
      const list = await fetchActiveMarketplaceProducts();
      setProducts(list);
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : 'Gagal memuat produk etalase.');
    } finally {
      setIsLoadingProducts(false);
    }
  }, []);

  const loadCollection = useCallback(async (user: ShopUser) => {
    setIsLoadingCollection(true);
    try {
      const list = await fetchBuyerCollection(user);
      setCollectionItems(list);
    } finally {
      setIsLoadingCollection(false);
    }
  }, []);

  // Bootstrap: load rate, storefront products, and re-fetch saved user session
  useEffect(() => {
    void loadLiveRate();
    void loadProducts();

    const stored = loadStoredSession();
    if (stored?.userId) {
      void fetchShopUserById(stored.userId).then((freshUser) => {
        if (freshUser) {
          setCurrentUser(freshUser);
          void loadCollection(freshUser);
        } else {
          clearStoredSession();
        }
      });
    }
  }, [loadLiveRate, loadProducts, loadCollection]);

  const openAuthModal = (tab: AuthModalInitialTab = 'login', banner?: string) => {
    setAuthInitialTab(currentUser ? 'settings' : tab);
    setAuthBanner(banner ?? null);
    setIsAuthModalOpen(true);
  };

  const handleAuthSuccess = (user: ShopUser) => {
    setCurrentUser(user);
    saveStoredSession({ userId: user.id, username: user.username });
    void loadCollection(user);
    void loadProducts();

    if (pendingBuyAfterAuth) {
      const queued = pendingBuyAfterAuth;
      setPendingBuyAfterAuth(null);
      setCheckoutProduct(queued);
    }
  };

  const handleLogout = () => {
    clearStoredSession();
    setCurrentUser(null);
    setCollectionItems([]);
    setPendingBuyAfterAuth(null);
    if (activeTab !== 'shop') {
      setActiveTab('shop');
    }
  };

  const handleProceedToBuy = (product: ShopProductWithSeller) => {
    setDetailProduct(null);
    if (!currentUser) {
      setPendingBuyAfterAuth(product);
      openAuthModal(
        'login',
        `Masuk atau daftar akun Dita Shop untuk membeli "${product.title}" dan menyimpannya ke Koleksi Saya.`,
      );
      return;
    }
    setCheckoutProduct(product);
  };

  const handlePaymentConfirmed = (_invoice: BearInvoice) => {
    if (currentUser) {
      void loadCollection(currentUser);
    }
    void loadProducts();
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesFormat = selectedFormat === 'Semua' || item.product_format === selectedFormat;
      if (!matchesFormat) return false;
      if (!q) return true;
      const sellerName = (item.seller?.shop_name || item.seller?.display_name || '').toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.product_format.toLowerCase().includes(q) ||
        sellerName.includes(q)
      );
    });
  }, [products, searchQuery, selectedFormat]);

  const rateIdr = snapshot?.current_rate_idr ?? null;

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-[#FDF8F3] text-[#2A1C16]">
      {/* Subtle Top Warm Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[360px] bg-[radial-gradient(ellipse_at_top,_rgba(244,184,82,0.14),_rgba(242,132,130,0.08)_45%,_transparent_75%)]"
      />

      {/* Sticky Glassmorphic Floating Navbar */}
      <Navbar
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'shop') {
            void loadProducts();
          } else if (tab === 'collection' && currentUser) {
            void loadCollection(currentUser);
          }
        }}
        currentUser={currentUser}
        collectionCount={collectionItems.length}
        rateIdr={rateIdr}
        isLoadingRate={isLoadingRate}
        rateError={rateError}
        onRefreshRate={() => void loadLiveRate()}
        onOpenAuth={() => openAuthModal(currentUser ? 'settings' : 'login')}
      />

      <main className="mx-auto w-full max-w-7xl px-2.5 pt-3.5 pb-16 sm:px-6 sm:pt-5">
        {/* =================================================== */}
        {/* TAB 1: ETALASE PEMBELI (BELANJA)                    */}
        {/* =================================================== */}
        {activeTab === 'shop' && (
          <div className="space-y-4 sm:space-y-5">
            {/* Compact Horizontal Boutique Hero Banner (<= ~175px on desktop so products sit above the fold!) */}
            <section className="relative overflow-hidden rounded-3xl border border-[#F4B852]/30 bg-gradient-to-r from-[#FFF5EA] via-[#FDE6DC] to-[#FCE3B4] px-4 py-4 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.22)] sm:px-7 sm:py-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-8 h-44 w-44 rounded-full bg-[#F4B852]/25 blur-xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-14 left-1/3 h-36 w-36 rounded-full bg-[#F28482]/20 blur-xl"
              />

              <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2">
                    <DitaKitIcon name="STORE_LOGO" size={22} className="rounded-lg" />
                    <span className="text-[11px] font-bold tracking-wide text-[#8A4A3E] sm:text-xs">
                      Mini-Marketplace Produk Digital × E-Banking Bear
                    </span>
                  </div>
                  <h1
                    className="font-display mt-1.5 text-xl leading-tight font-bold tracking-tight text-[#2A1C16] sm:text-3xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Belanja Karya Digital &amp; Jualan Instan Pakai BearPay
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C483E] sm:text-sm">
                    Scan QR BearPay, dana langsung masuk ke rekening penjual, dan konten produk terbuka otomatis.
                  </p>
                </div>

                {/* Live Compact Metrics + Quick CTAs */}
                <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <div className="grid grid-cols-2 items-center gap-3 rounded-2xl border border-white/70 bg-white/80 px-4 py-2.5 backdrop-blur-xs sm:flex sm:gap-4">
                    <div>
                      <span className="block text-[10px] font-semibold text-[#7A6155]">
                        Produk Aktif
                      </span>
                      <span className="font-mono text-base font-bold text-[#2A1C16] tabular-nums">
                        {products.length}
                      </span>
                    </div>
                    <div className="hidden h-7 w-px bg-[#2A1C16]/10 sm:block" aria-hidden="true" />
                    <div className="border-l border-[#2A1C16]/10 pl-3 sm:border-l-0 sm:pl-0">
                      <span className="block text-[10px] font-semibold text-[#7A6155]">
                        Kurs Bear Live
                      </span>
                      <span className="font-mono text-base font-bold text-[#2A1C16] tabular-nums">
                        {rateIdr !== null ? formatIdr(rateIdr) : '—'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                    <a
                      href="#etalase"
                      className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#2A1C16] px-4 py-2 text-xs font-bold text-[#FDF8F3] transition-colors hover:bg-[#3E2A22] whitespace-nowrap"
                    >
                      Jelajahi
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveTab('seller')}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#2A1C16]/15 bg-white/90 px-4 py-2 text-xs font-bold text-[#2A1C16] transition-colors hover:bg-white whitespace-nowrap"
                    >
                      <Store className="h-3.5 w-3.5 text-[#DE6866]" />
                      <span>Mulai Jualan</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Clean Search + Format Filter Bar */}
            <section
              id="etalase"
              aria-label="Filter katalog produk"
              className="flex flex-col gap-2.5 rounded-3xl border border-[#2A1C16]/8 bg-white/85 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4"
            >
              <div className="relative w-full sm:max-w-xs">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E766B]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari produk atau nama toko..."
                  className="w-full rounded-full border border-[#2A1C16]/12 bg-[#FDF8F3] py-2 pr-4 pl-10 text-xs font-medium text-[#2A1C16] placeholder:text-[#9D877D] focus:border-[#F4B852] focus:outline-none"
                />
              </div>

              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {['Semua', ...PRODUCT_FORMATS].map((fmt) => {
                  const active = selectedFormat === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setSelectedFormat(fmt)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-[#2A1C16] text-[#FDF8F3]'
                          : 'bg-[#FDF8F3] text-[#6E5950] hover:bg-[#F3E6D8] hover:text-[#2A1C16]'
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Product Grid / Loading / Empty State */}
            {isLoadingProducts ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-[370px] animate-pulse rounded-3xl border border-[#2A1C16]/8 bg-white/70 p-4"
                  >
                    <div className="aspect-[16/10] w-full rounded-2xl bg-[#F3E8DC]" />
                    <div className="mt-4 h-4 w-1/3 rounded bg-[#F3E8DC]" />
                    <div className="mt-2 h-6 w-3/4 rounded bg-[#F3E8DC]" />
                    <div className="mt-2 h-4 w-full rounded bg-[#F3E8DC]" />
                  </div>
                ))}
              </div>
            ) : productsError ? (
              <div className="rounded-3xl border border-[#F28482]/40 bg-[#FFF1F0] p-8 text-center">
                <p className="text-sm font-bold text-[#9F3634]">{productsError}</p>
                <button
                  type="button"
                  onClick={() => void loadProducts()}
                  className="mt-4 rounded-full bg-[#2A1C16] px-5 py-2 text-xs font-bold text-[#FDF8F3]"
                >
                  Coba Muat Ulang
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#2A1C16]/15 bg-white p-10 text-center shadow-[0_14px_34px_-24px_rgba(42,28,22,0.16)]">
                <div className="mx-auto flex justify-center">
                  <DitaKitIcon
                    name={products.length === 0 ? 'ADD_PRODUCT' : 'BUYER_BAG'}
                    size={64}
                    className="rounded-2xl"
                  />
                </div>
                <h2 className="font-display mt-4 text-2xl font-bold text-[#2A1C16]">
                  {products.length === 0
                    ? 'Etalase Dita Shop Siap Diisi Produk Pertama!'
                    : 'Tidak ada produk yang cocok dengan filter'}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#6E5950] sm:text-sm">
                  {products.length === 0
                    ? 'Jadilah penjual pertama di Dita Shop! Daftar sebagai Penjual, tautkan rekening E-Banking Bear, dan publikasikan produk digitalmu dalam 1 menit.'
                    : 'Coba ubah kata kunci pencarian atau pilih kategori "Semua" untuk melihat produk lainnya.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {products.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('seller')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#2A1C16] px-6 py-2.5 text-xs font-bold text-[#FDF8F3] hover:bg-[#3E2A22]"
                    >
                      <DitaKitIcon name="SELLER_STUDIO" size={20} className="rounded-md" />
                      <span>Buka Seller Studio &amp; Tambah Produk</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedFormat('Semua');
                      }}
                      className="inline-flex min-h-[42px] items-center rounded-full bg-[#2A1C16] px-5 py-2 text-xs font-bold text-[#FDF8F3]"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <section aria-label="Daftar produk etalase">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      rateIdr={rateIdr}
                      onSelect={(selected) => setDetailProduct(selected)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* =================================================== */}
        {/* TAB 2: KOLEKSI SAYA (PEMBELI)                       */}
        {/* =================================================== */}
        {activeTab === 'collection' && (
          <BuyerCollectionView
            currentUser={currentUser}
            items={collectionItems}
            isLoading={isLoadingCollection}
            rateIdr={rateIdr}
            onRefresh={() => {
              if (currentUser) void loadCollection(currentUser);
            }}
            onOpenAuth={openAuthModal}
            onBrowseShop={() => setActiveTab('shop')}
          />
        )}

        {/* =================================================== */}
        {/* TAB 3: SELLER STUDIO (PENJUAL)                      */}
        {/* =================================================== */}
        {activeTab === 'seller' && (
          <SellerStudioView
            currentUser={currentUser}
            rateIdr={rateIdr}
            onOpenAuth={openAuthModal}
            onUserUpdated={handleAuthSuccess}
            onProductsMutated={() => void loadProducts()}
            onGoToShop={() => {
              setActiveTab('shop');
              void loadProducts();
            }}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#2A1C16]/8 bg-white/60 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-[#6E5950] sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-2 font-semibold text-[#2A1C16]">
            <DitaKitIcon name="STORE_LOGO" size={22} className="rounded-md" />
            <span>Dita Shop · Mini-Marketplace 2 Peran × BearPay</span>
          </div>
          <p className="flex items-center gap-1.5">
            {isLoadingRate && <Loader2 className="h-3 w-3 animate-spin" />}
            <span>Pembayaran otomatis terhubung langsung ke E-Banking Bear</span>
          </p>
        </div>
      </footer>

      {/* Modals */}
      <ProductDetailModal
        product={detailProduct}
        currentUserId={currentUser?.id ?? null}
        rateIdr={rateIdr}
        onClose={() => setDetailProduct(null)}
        onProceedToBuy={handleProceedToBuy}
      />

      <BearPayModal
        product={checkoutProduct}
        buyerUser={currentUser}
        liveRateIdr={rateIdr}
        onClose={() => setCheckoutProduct(null)}
        onPaymentConfirmed={handlePaymentConfirmed}
      />

      <AuthAccountModal
        isOpen={isAuthModalOpen}
        initialTab={authInitialTab}
        contextBanner={authBanner}
        currentUser={currentUser}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingBuyAfterAuth(null);
        }}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
      />
    </div>
  );
}
