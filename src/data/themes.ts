export type ThumbnailThemeKey =
  | 'warm_cream'
  | 'honey_gold'
  | 'blush_rose'
  | 'sage_mint'
  | 'espresso_dark'
  | 'lavender_mist';

export interface ThumbnailThemeConfig {
  key: ThumbnailThemeKey;
  label: string;
  swatch: string;
  gradientClass: string;
  accentCircleClass: string;
  secondaryCircleClass: string;
  textColorClass: string;
  subTextColorClass: string;
  pillBgClass: string;
  isDark?: boolean;
}

export const THUMBNAIL_THEMES: Record<ThumbnailThemeKey, ThumbnailThemeConfig> = {
  warm_cream: {
    key: 'warm_cream',
    label: 'Warm Cream',
    swatch: '#F7E7D4',
    gradientClass: 'from-[#FFF9F2] via-[#F9ECDC] to-[#F3DBC2]',
    accentCircleClass: 'bg-[#F4B852]/25',
    secondaryCircleClass: 'bg-[#F28482]/20',
    textColorClass: 'text-[#2A1C16]',
    subTextColorClass: 'text-[#6E5950]',
    pillBgClass: 'bg-white/85 text-[#2A1C16]',
  },
  honey_gold: {
    key: 'honey_gold',
    label: 'Honey Gold',
    swatch: '#F4B852',
    gradientClass: 'from-[#FFF4DA] via-[#FDE1A6] to-[#F6C46B]',
    accentCircleClass: 'bg-white/40',
    secondaryCircleClass: 'bg-[#D9962B]/25',
    textColorClass: 'text-[#2A1C16]',
    subTextColorClass: 'text-[#6A4513]',
    pillBgClass: 'bg-white/85 text-[#5D3B0B]',
  },
  blush_rose: {
    key: 'blush_rose',
    label: 'Blush Rose',
    swatch: '#F28482',
    gradientClass: 'from-[#FFF1F0] via-[#FCD9D7] to-[#F7B6B4]',
    accentCircleClass: 'bg-white/40',
    secondaryCircleClass: 'bg-[#DE6866]/25',
    textColorClass: 'text-[#3B1918]',
    subTextColorClass: 'text-[#7F3937]',
    pillBgClass: 'bg-white/85 text-[#8A3230]',
  },
  sage_mint: {
    key: 'sage_mint',
    label: 'Sage Mint',
    swatch: '#8FC8A9',
    gradientClass: 'from-[#F1FAF5] via-[#D7EFE1] to-[#B7DFC8]',
    accentCircleClass: 'bg-white/45',
    secondaryCircleClass: 'bg-[#22C55E]/20',
    textColorClass: 'text-[#183526]',
    subTextColorClass: 'text-[#39624B]',
    pillBgClass: 'bg-white/85 text-[#175534]',
  },
  espresso_dark: {
    key: 'espresso_dark',
    label: 'Espresso Dark',
    swatch: '#2A1C16',
    gradientClass: 'from-[#3B2820] via-[#2A1C16] to-[#1D120E]',
    accentCircleClass: 'bg-[#F4B852]/20',
    secondaryCircleClass: 'bg-[#F28482]/18',
    textColorClass: 'text-[#FDF8F3]',
    subTextColorClass: 'text-[#D8C3B5]',
    pillBgClass: 'bg-[#FDF8F3]/14 text-[#FDF8F3] border border-[#FDF8F3]/15',
    isDark: true,
  },
  lavender_mist: {
    key: 'lavender_mist',
    label: 'Lavender Mist',
    swatch: '#C5B6E8',
    gradientClass: 'from-[#F7F4FD] via-[#E8E0F8] to-[#D5C6F2]',
    accentCircleClass: 'bg-white/45',
    secondaryCircleClass: 'bg-[#8E76C9]/20',
    textColorClass: 'text-[#281E42]',
    subTextColorClass: 'text-[#5A4B7D]',
    pillBgClass: 'bg-white/85 text-[#3F2E6B]',
  },
};

export const THUMBNAIL_THEME_LIST: ThumbnailThemeConfig[] = Object.values(THUMBNAIL_THEMES);

export const PRODUCT_FORMATS = [
  'Digital File',
  'Wallpaper Pack',
  'Template / Planner',
  'E-Book / Panduan',
  'Voucher / Kupon',
  'Jasa / Request',
  'Produk Fisik',
] as const;

export type ProductFormat = (typeof PRODUCT_FORMATS)[number];

export function getThumbnailTheme(key: string | null | undefined): ThumbnailThemeConfig {
  if (key && key in THUMBNAIL_THEMES) {
    return THUMBNAIL_THEMES[key as ThumbnailThemeKey];
  }
  return THUMBNAIL_THEMES.warm_cream;
}

export function calculateDiscountPercent(
  priceBear: number,
  originalPriceBear: number | null | undefined,
): number | null {
  if (
    originalPriceBear == null ||
    !Number.isFinite(originalPriceBear) ||
    !Number.isFinite(priceBear) ||
    originalPriceBear <= priceBear ||
    originalPriceBear <= 0
  ) {
    return null;
  }
  const pct = Math.round(((originalPriceBear - priceBear) / originalPriceBear) * 100);
  return pct > 0 ? pct : null;
}
