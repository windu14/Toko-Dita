import { useState } from 'react';

const BEAR_CURRENCY_PRIMARY_SRC =
  '/assets/aistudio/Currency_icon_design_specification_2aa02a22_0eb3b2aa.png';
const BEAR_CURRENCY_FALLBACK_SRC = '/bear_currency.png';

export type BearPriceSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface BearCurrencyIconProps {
  size?: number;
  className?: string;
}

export function BearCurrencyIcon({ size = 20, className = '' }: BearCurrencyIconProps) {
  const [src, setSrc] = useState(BEAR_CURRENCY_PRIMARY_SRC);
  // The transparent 1024x1024 PNG has ~26% vertical and ~49% horizontal outer padding;
  // framing it in a 0.74 aspect box at 1.3x scale crops dead whitespace cleanly without clipping.
  const frameWidth = Math.max(10, Math.round(size * 0.74));

  return (
    <span
      style={{ width: frameWidth, height: size }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden align-middle select-none ${className}`}
    >
      <img
        src={src}
        alt="Bear"
        width={size}
        height={size}
        draggable={false}
        onError={() => {
          if (src !== BEAR_CURRENCY_FALLBACK_SRC) {
            setSrc(BEAR_CURRENCY_FALLBACK_SRC);
          }
        }}
        style={{ width: size, height: size }}
        className="max-w-none shrink-0 scale-[1.3] object-contain select-none"
      />
    </span>
  );
}

const PRICE_SIZE_CONFIG: Record<
  BearPriceSize,
  { icon: number; text: string; gap: string }
> = {
  xs: { icon: 16, text: 'text-xs', gap: 'gap-1' },
  sm: { icon: 19, text: 'text-sm', gap: 'gap-1' },
  md: { icon: 22, text: 'text-base', gap: 'gap-1.5' },
  lg: { icon: 26, text: 'text-xl', gap: 'gap-1.5' },
  xl: { icon: 30, text: 'text-2xl', gap: 'gap-1.5' },
  '2xl': { icon: 36, text: 'text-3xl', gap: 'gap-2' },
};

function formatBearAmountNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe * 100) / 100;
  if (Number.isInteger(rounded)) {
    return rounded.toLocaleString('id-ID', {
      maximumFractionDigits: 0,
    });
  }
  return rounded.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

interface BearPriceProps {
  amount: number;
  size?: BearPriceSize;
  crossedOut?: boolean;
  className?: string;
}

export function BearPrice({
  amount,
  size = 'md',
  crossedOut = false,
  className = '',
}: BearPriceProps) {
  const cfg = PRICE_SIZE_CONFIG[size];
  const formatted = formatBearAmountNumber(amount);
  const hasCustomSize =
    /\btext-(?:xs|sm|base|lg|xl|2xl|3xl|4xl|\[)/.test(className) && !/\btext-\[#/.test(className);
  const hasCustomColor =
    /\btext-\[#|\btext-(?:white|black|inherit|current|transparent|green|emerald|red|rose|amber|yellow|orange|slate|gray|zinc|neutral|stone)/.test(
      className,
    );
  const defaultColor = crossedOut ? 'text-[#9D877D]' : 'text-[#2A1C16]';

  return (
    <span
      className={`inline-flex items-center font-mono tabular-nums ${cfg.gap} ${
        hasCustomSize ? '' : cfg.text
      } ${crossedOut ? 'font-medium' : 'font-bold'} ${
        hasCustomColor ? '' : defaultColor
      } ${className}`}
    >
      <BearCurrencyIcon
        size={crossedOut ? Math.max(14, cfg.icon - 1) : cfg.icon}
        className={crossedOut ? 'opacity-65' : ''}
      />
      <span className={crossedOut ? 'line-through' : ''}>{formatted}</span>
    </span>
  );
}
