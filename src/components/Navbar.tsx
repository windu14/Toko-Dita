import { RefreshCw } from 'lucide-react';
import type { ShopUser } from '../lib/supabase';
import { formatIdr } from '../utils/format';
import { DitaKitIcon } from './DitaKitIcon';
import { BearCurrencyIcon } from './BearCurrency';

export type ActiveTab = 'shop' | 'collection' | 'seller';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  currentUser: ShopUser | null;
  collectionCount: number;
  rateIdr: number | null;
  isLoadingRate: boolean;
  rateError: string | null;
  onRefreshRate: () => void;
  onOpenAuth: () => void;
}

export function Navbar({
  activeTab,
  onChangeTab,
  currentUser,
  collectionCount,
  rateIdr,
  isLoadingRate,
  rateError,
  onRefreshRate,
  onOpenAuth,
}: NavbarProps) {
  const navItems: Array<{
    key: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: 'BUYER_BAG' | 'INSTANT_DL' | 'SELLER_STUDIO';
    badge?: number;
  }> = [
    { key: 'shop', label: 'Belanja', mobileLabel: 'Belanja', icon: 'BUYER_BAG' },
    {
      key: 'collection',
      label: 'Koleksi Saya',
      mobileLabel: 'Koleksi',
      icon: 'INSTANT_DL',
      badge: collectionCount > 0 ? collectionCount : undefined,
    },
    { key: 'seller', label: 'Seller Studio', mobileLabel: 'Studio', icon: 'SELLER_STUDIO' },
  ];

  return (
    <header className="sticky top-2 z-40 mx-auto w-full max-w-7xl px-2.5 sm:top-2.5 sm:px-6">
      <div className="w-full overflow-hidden rounded-3xl border border-[#2A1C16]/10 bg-[#FDF8F3]/90 px-2.5 py-2 shadow-[0_12px_32px_-20px_rgba(42,28,22,0.24)] backdrop-blur-md sm:px-3.5 lg:rounded-full lg:px-4">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Store Logo + Brand */}
          <button
            type="button"
            onClick={() => onChangeTab('shop')}
            className="flex min-w-0 shrink-0 items-center gap-2 rounded-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F28482]"
          >
            <DitaKitIcon name="STORE_LOGO" size={30} className="rounded-xl shadow-2xs sm:h-8 sm:w-8" />
            <div className="leading-none">
              <span className="font-display block text-[15px] font-bold tracking-tight text-[#2A1C16] whitespace-nowrap sm:text-lg">
                Dita Shop
              </span>
              <span className="hidden text-[10px] font-semibold text-[#8A6D5E] sm:block">
                BearPay Marketplace
              </span>
            </div>
          </button>

          {/* Center: Mode Switcher Pill (Desktop) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-full border border-[#2A1C16]/8 bg-white/90 p-1 lg:flex"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onChangeTab(item.key)}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B852] ${
                    isActive
                      ? 'bg-[#2A1C16] text-[#FDF8F3] shadow-xs'
                      : 'text-[#5C483E] hover:bg-[#FDF8F3] hover:text-[#2A1C16]'
                  }`}
                >
                  <DitaKitIcon name={item.icon} size={20} className="rounded-md" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        isActive ? 'bg-[#F4B852] text-[#2A1C16]' : 'bg-[#FDEBEA] text-[#A84240]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Live Kurs Pill + Profile / Login Button */}
          <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Live Kurs Pill */}
            <div
              className="flex items-center gap-1 rounded-full border border-[#2A1C16]/10 bg-white py-1 pr-1 pl-2 shadow-2xs sm:gap-2 sm:pl-3"
              title="Kurs live Bear ke Rupiah dari Supabase"
            >
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span
                  className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    rateError ? 'bg-[#F28482]' : 'animate-ping bg-[#22C55E]'
                  }`}
                />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    rateError ? 'bg-[#DE6866]' : 'bg-[#22C55E]'
                  }`}
                />
              </span>

              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2A1C16] tabular-nums whitespace-nowrap sm:text-xs">
                {isLoadingRate && rateIdr === null ? (
                  <span className="text-[#6E5950]">Kurs...</span>
                ) : rateIdr !== null ? (
                  <>
                    <BearCurrencyIcon size={18} />
                    <span>1 =</span>
                    <span className="font-mono font-bold">{formatIdr(rateIdr)}</span>
                  </>
                ) : (
                  <span className="text-[#B84A48]">Offline</span>
                )}
              </span>

              <button
                type="button"
                onClick={onRefreshRate}
                disabled={isLoadingRate}
                aria-label="Segarkan kurs Bear"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FDF8F3] text-[#2A1C16] transition-colors hover:bg-[#F4B852]/35 disabled:opacity-60 sm:h-6 sm:w-6"
              >
                <RefreshCw
                  className={`h-2.5 w-2.5 sm:h-3 sm:w-3 ${isLoadingRate ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Profile / Login Trigger — Compact avatar circle on narrow phones so it never overflows */}
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label={currentUser ? `Pengaturan akun ${currentUser.display_name}` : 'Masuk atau Daftar'}
              className={`inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#2A1C16]/12 bg-white text-xs font-bold text-[#2A1C16] shadow-2xs transition-colors hover:bg-[#FFF5E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F28482] whitespace-nowrap sm:min-h-[38px] sm:gap-2 ${
                currentUser ? 'p-1 sm:py-1 sm:pr-3 sm:pl-1.5' : 'py-1 pr-2.5 pl-1.5 sm:pr-3'
              }`}
            >
              <DitaKitIcon name="USER_PROFILE" size={24} className="rounded-full" />
              {currentUser ? (
                <span className="hidden items-center gap-1.5 sm:flex">
                  <span className="max-w-[110px] truncate">{currentUser.display_name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      currentUser.role === 'SELLER'
                        ? 'bg-[#FFF3D6] text-[#8A540C]'
                        : 'bg-[#FDEBEA] text-[#A84240]'
                    }`}
                  >
                    {currentUser.role === 'SELLER' ? 'Penjual' : 'Pembeli'}
                  </span>
                </span>
              ) : (
                <>
                  <span className="text-[11px] sm:hidden">Masuk</span>
                  <span className="hidden sm:inline">Masuk / Daftar</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Mode Switcher Row — Crisp short labels that never truncate */}
        <nav
          aria-label="Navigasi mobile"
          className="mt-2 grid grid-cols-3 gap-1 rounded-2xl border border-[#2A1C16]/8 bg-white/95 p-1 lg:hidden"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onChangeTab(item.key)}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#2A1C16] text-[#FDF8F3] shadow-xs'
                    : 'text-[#5C483E] hover:bg-[#FDF8F3]'
                }`}
              >
                <DitaKitIcon name={item.icon} size={18} className="shrink-0 rounded-md" />
                <span className="sm:hidden">{item.mobileLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                      isActive ? 'bg-[#F4B852] text-[#2A1C16]' : 'bg-[#FDEBEA] text-[#A84240]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
