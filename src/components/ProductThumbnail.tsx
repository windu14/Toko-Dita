import { useEffect, useState } from 'react';
import { calculateDiscountPercent, getThumbnailTheme } from '../data/themes';
import { DitaKitIcon } from './DitaKitIcon';

interface ProductThumbnailProps {
  title: string;
  productFormat: string;
  thumbnailTheme: string;
  thumbnailUrl?: string | null;
  priceBear: number;
  originalPriceBear?: number | null;
  isUnlimited: boolean;
  stockQty: number | null;
  size?: 'card' | 'detail' | 'compact';
}

export function ProductThumbnail({
  title,
  productFormat,
  thumbnailTheme,
  thumbnailUrl,
  priceBear,
  originalPriceBear,
  isUnlimited,
  stockQty,
  size = 'card',
}: ProductThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [thumbnailUrl]);

  const theme = getThumbnailTheme(thumbnailTheme);
  const discountPct = calculateDiscountPercent(priceBear, originalPriceBear);
  const isOutOfStock = !isUnlimited && (stockQty ?? 0) <= 0;
  const showCustomImage = Boolean(thumbnailUrl && thumbnailUrl.trim() && !imgFailed);
  const isCompact = size === 'compact';

  return (
    <div
      className={`relative aspect-[16/10] w-full overflow-hidden ${
        isCompact ? 'rounded-xl' : 'rounded-2xl'
      } bg-gradient-to-br ${theme.gradientClass} select-none`}
    >
      {showCustomImage ? (
        <>
          <img
            src={thumbnailUrl!}
            alt={title || 'Thumbnail produk'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
          {!isCompact && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/15" />
          )}
        </>
      ) : (
        <>
          {/* Refined geometric aesthetic plain-theme composition */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full ${theme.accentCircleClass} blur-sm`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full ${theme.secondaryCircleClass}`}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 320 200"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
            fill="none"
          >
            <circle
              cx="260"
              cy="40"
              r="64"
              stroke={theme.isDark ? '#FDF8F3' : '#2A1C16'}
              strokeOpacity="0.18"
              strokeWidth="1.2"
            />
            <path
              d="M22 172 C 94 134, 178 188, 298 142"
              stroke={theme.isDark ? '#F4B852' : '#2A1C16'}
              strokeOpacity="0.18"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>

          {/* Center typographic centerpiece */}
          <div
            className={`relative flex h-full w-full flex-col items-center justify-center text-center ${
              isCompact ? 'px-2.5 py-2' : 'px-5 py-8'
            }`}
          >
            <span
              className={`font-display line-clamp-2 max-w-[92%] font-bold tracking-tight ${
                isCompact
                  ? 'text-xs leading-tight'
                  : size === 'detail'
                    ? 'text-2xl sm:text-3xl'
                    : 'text-lg sm:text-xl'
              } ${theme.textColorClass}`}
              style={{ textWrap: 'balance' }}
            >
              {title.trim() || 'Nama Produk Anda'}
            </span>
            {!isCompact && (
              <span
                className={`mt-1.5 text-[11px] font-medium tracking-wide ${theme.subTextColorClass}`}
              >
                Dita Shop · {productFormat || 'Digital File'}
              </span>
            )}
          </div>
        </>
      )}

      {/* Full Overlay Badges ONLY on card & detail sizes (NEVER overlapping on compact thumbnails!) */}
      {!isCompact && (
        <>
          {/* Non-colliding Top Row: Format (left) & Discount (right) */}
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
            <span
              className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-sm ${
                showCustomImage ? 'bg-white/92 text-[#2A1C16]' : theme.pillBgClass
              }`}
            >
              <DitaKitIcon name="PRODUCT_FORMAT" size={15} className="shrink-0 rounded-md" />
              <span className="truncate">{productFormat || 'Digital File'}</span>
            </span>

            {discountPct !== null && (
              <span className="inline-flex shrink-0 items-center rounded-full bg-[#DE6866] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm whitespace-nowrap">
                HEMAT {discountPct}%
              </span>
            )}
          </div>

          {/* Bottom-Left Stock Pill */}
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10">
            {isOutOfStock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2A1C16]/90 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                Stok Habis
              </span>
            ) : isUnlimited ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAFBF0]/95 px-2.5 py-1 text-[11px] font-semibold text-[#15803D] shadow-2xs backdrop-blur-xs">
                <DitaKitIcon name="STOCK_UNLIMITED" size={15} className="rounded-md bg-transparent" />
                <span>Stok Tanpa Batas</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2EE]/95 px-2.5 py-1 text-[11px] font-bold text-[#B84341] shadow-2xs backdrop-blur-xs">
                <DitaKitIcon name="STOCK_LIMITED" size={15} className="rounded-md bg-transparent" />
                <span>Sisa {stockQty}</span>
              </span>
            )}
          </div>
        </>
      )}

      {/* Out of stock dimmed scrim */}
      {isOutOfStock && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#2A1C16]/45 backdrop-blur-[1px]">
          <span
            className={`rounded-full border border-white/30 bg-[#2A1C16]/90 font-bold tracking-wide text-white ${
              isCompact ? 'px-2.5 py-0.5 text-[10px]' : 'px-4 py-1.5 text-xs'
            }`}
          >
            Habis
          </span>
        </div>
      )}
    </div>
  );
}
