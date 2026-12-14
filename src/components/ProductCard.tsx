import { Check, ShieldCheck } from 'lucide-react';
import type { ShopProductWithSeller } from '../lib/supabase';
import { calculateDiscountPercent } from '../data/themes';
import { formatIdr } from '../utils/format';
import { ProductThumbnail } from './ProductThumbnail';
import { BearPrice } from './BearCurrency';

interface ProductCardProps {
  product: ShopProductWithSeller;
  rateIdr: number | null;
  onSelect?: (product: ShopProductWithSeller) => void;
  isPreview?: boolean;
}

export function ProductCard({
  product,
  rateIdr,
  onSelect,
  isPreview = false,
}: ProductCardProps) {
  const isOutOfStock = !product.is_unlimited && (product.stock_qty ?? 0) <= 0;
  const discountPct = calculateDiscountPercent(product.price_bear, product.original_price_bear);
  const estimatedIdr = rateIdr !== null ? product.price_bear * rateIdr : null;
  const sellerName =
    product.seller?.shop_name || product.seller?.display_name || 'Penjual Dita Shop';
  const hasVerifiedBear = Boolean(product.seller?.linked_bear_account);
  const previewBenefits = (product.benefits ?? []).slice(0, 2);

  return (
    <article
      onClick={!isPreview && onSelect ? () => onSelect(product) : undefined}
      className={`group flex flex-col overflow-hidden rounded-3xl border border-[#2A1C16]/8 bg-white p-3.5 shadow-[0_14px_34px_-24px_rgba(42,28,22,0.22)] transition-all duration-200 ${
        !isPreview
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#F4B852]/50 hover:shadow-[0_22px_42px_-22px_rgba(42,28,22,0.28)]'
          : ''
      }`}
    >
      {/* Thumbnail Showcase */}
      <ProductThumbnail
        title={product.title}
        productFormat={product.product_format}
        thumbnailTheme={product.thumbnail_theme}
        thumbnailUrl={product.thumbnail_url}
        priceBear={product.price_bear}
        originalPriceBear={product.original_price_bear}
        isUnlimited={product.is_unlimited}
        stockQty={product.stock_qty}
      />

      {/* Body */}
      <div className="flex flex-1 flex-col pt-3.5">
        {/* Seller Line */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#7A6155]">
          <span className="truncate">{sellerName}</span>
          {hasVerifiedBear && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[#15803D]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BearPay</span>
            </span>
          )}
        </div>

        {/* Product Title */}
        <h3 className="font-display mt-1.5 line-clamp-1 text-lg leading-snug font-bold text-[#2A1C16]">
          {product.title.trim() || 'Nama Produk Baru'}
        </h3>

        {/* 2-line Description */}
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-[#6E5950]">
          {product.description.trim() || 'Deskripsi singkat produk akan tampil di sini.'}
        </p>

        {/* Preview first 2 Benefits */}
        {previewBenefits.length > 0 && (
          <ul className="mt-3 space-y-1">
            {previewBenefits.map((benefit, index) => (
              <li
                key={`${benefit}-${index}`}
                className="flex items-center gap-1.5 text-[11px] font-medium text-[#544139]"
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EAFBF0] text-[#15803D]">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="truncate">{benefit}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Bottom Price & Action */}
        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-2 border-t border-[#2A1C16]/8 pt-3.5">
            <div className="min-w-0">
              {discountPct !== null && product.original_price_bear !== null && (
                <div className="mb-0.5 flex items-center gap-1.5">
                  <BearPrice amount={product.original_price_bear} size="xs" crossedOut />
                  <span className="text-[10px] font-bold text-[#DE6866]">-{discountPct}%</span>
                </div>
              )}

              <BearPrice amount={product.price_bear} size="lg" className="tracking-tight" />

              <p className="mt-0.5 text-[11px] font-medium text-[#6E5950] tabular-nums">
                {estimatedIdr !== null ? `≈ ${formatIdr(estimatedIdr)}` : 'Memuat kurs...'}
              </p>
            </div>

            <button
              type="button"
              disabled={isOutOfStock || isPreview}
              onClick={(e) => {
                e.stopPropagation();
                if (!isPreview && onSelect) onSelect(product);
              }}
              className={`inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                isOutOfStock
                  ? 'cursor-not-allowed bg-[#EAE0D7] text-[#8E7A70]'
                  : 'bg-[#2A1C16] text-[#FDF8F3] hover:bg-[#3E2A22] active:scale-[0.98]'
              }`}
            >
              {isOutOfStock ? 'Stok Habis' : 'Lihat & Beli'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
