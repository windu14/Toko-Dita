import { useEffect, useState, type CSSProperties } from 'react';
import {
  Award,
  CheckCircle2,
  CloudDownload,
  FolderOpen,
  Hourglass,
  Infinity as InfinityIcon,
  Landmark,
  ListChecks,
  PackagePlus,
  Palette,
  QrCode,
  ShoppingBag,
  Store,
  Tag,
  TrendingUp,
  UserRoundCog,
  type LucideIcon,
} from 'lucide-react';

export type DitaKitIconName =
  | 'STORE_LOGO'
  | 'BUYER_BAG'
  | 'SELLER_STUDIO'
  | 'LINKED_BANK'
  | 'ADD_PRODUCT'
  | 'PROMO_TAG'
  | 'STOCK_LIMITED'
  | 'STOCK_UNLIMITED'
  | 'PRODUCT_FORMAT'
  | 'BENEFIT_LIST'
  | 'THUMB_THEME'
  | 'QR_BEARPAY'
  | 'PAID_STAMP'
  | 'INSTANT_DL'
  | 'SELLER_REVENUE'
  | 'USER_PROFILE';

interface SpriteCoord {
  col: number;
  row: number;
  fallback: LucideIcon;
  fallbackColor: string;
}

const ICON_MAP: Record<DitaKitIconName, SpriteCoord> = {
  STORE_LOGO: { col: 0, row: 0, fallback: Store, fallbackColor: '#2A1C16' },
  BUYER_BAG: { col: 1, row: 0, fallback: ShoppingBag, fallbackColor: '#DE6866' },
  SELLER_STUDIO: { col: 2, row: 0, fallback: Award, fallbackColor: '#C57F1A' },
  LINKED_BANK: { col: 3, row: 0, fallback: Landmark, fallbackColor: '#B57414' },
  ADD_PRODUCT: { col: 0, row: 1, fallback: PackagePlus, fallbackColor: '#C76944' },
  PROMO_TAG: { col: 1, row: 1, fallback: Tag, fallbackColor: '#D9962B' },
  STOCK_LIMITED: { col: 2, row: 1, fallback: Hourglass, fallbackColor: '#B57414' },
  STOCK_UNLIMITED: { col: 3, row: 1, fallback: InfinityIcon, fallbackColor: '#D9962B' },
  PRODUCT_FORMAT: { col: 0, row: 2, fallback: FolderOpen, fallbackColor: '#C77A57' },
  BENEFIT_LIST: { col: 1, row: 2, fallback: ListChecks, fallbackColor: '#1F9D55' },
  THUMB_THEME: { col: 2, row: 2, fallback: Palette, fallbackColor: '#DE6866' },
  QR_BEARPAY: { col: 3, row: 2, fallback: QrCode, fallbackColor: '#7A4F2C' },
  PAID_STAMP: { col: 0, row: 3, fallback: CheckCircle2, fallbackColor: '#22C55E' },
  INSTANT_DL: { col: 1, row: 3, fallback: CloudDownload, fallbackColor: '#C57F1A' },
  SELLER_REVENUE: { col: 2, row: 3, fallback: TrendingUp, fallbackColor: '#DE6866' },
  USER_PROFILE: { col: 3, row: 3, fallback: UserRoundCog, fallbackColor: '#7A4F2C' },
};

const SPRITE_SOURCES = [
  '/assets/aistudio/E-commerce_UI_icon_sprite_sheet_95a85fa5_f1b42aeb.jpg',
  '/dita_shop_kit.png',
];

type SliceCache = {
  status: 'idle' | 'loading' | 'ready-slices' | 'ready-css' | 'error';
  activeSrc: string | null;
  slices: Partial<Record<DitaKitIconName, string>>;
  listeners: Set<() => void>;
};

const cache: SliceCache = {
  status: 'idle',
  activeSrc: null,
  slices: {},
  listeners: new Set(),
};

function notifyListeners() {
  cache.listeners.forEach((fn) => fn());
}

function sliceSpriteSheetToDataUrls(img: HTMLImageElement): Partial<Record<DitaKitIconName, string>> | null {
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, w, h);

    // Sample warm cream corner pixel as background reference
    const bgR = data[0];
    const bgG = data[1];
    const bgB = data[2];

    const isInk = (x: number, y: number): boolean => {
      const idx = (y * w + x) * 4;
      const dr = Math.abs(data[idx] - bgR);
      const dg = Math.abs(data[idx + 1] - bgG);
      const db = Math.abs(data[idx + 2] - bgB);
      return dr + dg + db > 28;
    };

    // Find tight outer bounds of the entire 4x4 icon grid
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;

    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (isInk(x, y)) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) return null;

    const gridW = maxX - minX;
    const gridH = maxY - minY;
    const cellW = gridW / 4;
    const cellH = gridH / 4;

    const outSize = 144;
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = outSize;
    tileCanvas.height = outSize;
    const tCtx = tileCanvas.getContext('2d');
    if (!tCtx) return null;

    const bgHex = `rgb(${bgR}, ${bgG}, ${bgB})`;
    const result: Partial<Record<DitaKitIconName, string>> = {};

    (Object.keys(ICON_MAP) as DitaKitIconName[]).forEach((key) => {
      const { col, row } = ICON_MAP[key];
      const rx0 = Math.max(0, Math.floor(minX + col * cellW));
      const rx1 = Math.min(w - 1, Math.ceil(minX + (col + 1) * cellW));
      const ry0 = Math.max(0, Math.floor(minY + row * cellH));
      const ry1 = Math.min(h - 1, Math.ceil(minY + (row + 1) * cellH));

      // Refine bounding box for this specific icon inside its cell
      let bx0 = rx1;
      let bx1 = rx0;
      let by0 = ry1;
      let by1 = ry0;

      for (let y = ry0; y <= ry1; y++) {
        for (let x = rx0; x <= rx1; x++) {
          if (isInk(x, y)) {
            if (x < bx0) bx0 = x;
            if (x > bx1) bx1 = x;
            if (y < by0) by0 = y;
            if (y > by1) by1 = y;
          }
        }
      }

      if (bx1 <= bx0 || by1 <= by0) {
        bx0 = rx0;
        bx1 = rx1;
        by0 = ry0;
        by1 = ry1;
      }

      const bw = bx1 - bx0 + 1;
      const bh = by1 - by0 + 1;
      const side = Math.max(bw, bh);
      const pad = Math.round(side * 0.12);
      const cropSide = side + pad * 2;
      const cx = (bx0 + bx1) / 2;
      const cy = (by0 + by1) / 2;

      const sx = Math.max(0, Math.min(w - cropSide, Math.round(cx - cropSide / 2)));
      const sy = Math.max(0, Math.min(h - cropSide, Math.round(cy - cropSide / 2)));
      const sw = Math.min(cropSide, w - sx);
      const sh = Math.min(cropSide, h - sy);

      tCtx.fillStyle = bgHex;
      tCtx.fillRect(0, 0, outSize, outSize);
      tCtx.imageSmoothingEnabled = true;
      tCtx.imageSmoothingQuality = 'high';
      tCtx.drawImage(img, sx, sy, sw, sh, 0, 0, outSize, outSize);

      result[key] = tileCanvas.toDataURL('image/png');
    });

    return result;
  } catch {
    return null;
  }
}

function loadSpriteSheet() {
  if (cache.status !== 'idle') return;
  cache.status = 'loading';

  const trySource = (index: number) => {
    if (index >= SPRITE_SOURCES.length) {
      cache.status = 'error';
      notifyListeners();
      return;
    }

    const src = SPRITE_SOURCES[index];
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      cache.activeSrc = src;
      const slices = sliceSpriteSheetToDataUrls(img);
      if (slices && Object.keys(slices).length === 16) {
        cache.slices = slices;
        cache.status = 'ready-slices';
      } else {
        cache.status = 'ready-css';
      }
      notifyListeners();
    };

    img.onerror = () => {
      trySource(index + 1);
    };

    img.src = src;
  };

  trySource(0);
}

interface DitaKitIconProps {
  name: DitaKitIconName;
  size?: number;
  className?: string;
}

export function DitaKitIcon({ name, size = 32, className = '' }: DitaKitIconProps) {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const listener = () => forceUpdate((n) => n + 1);
    cache.listeners.add(listener);
    loadSpriteSheet();
    return () => {
      cache.listeners.delete(listener);
    };
  }, []);

  const spec = ICON_MAP[name];
  const FallbackIcon = spec.fallback;
  const boxStyle: CSSProperties = { width: size, height: size };

  // Mode 1: Precision auto-sliced tile (zero distortion on 16:9 or 1:1 sprite sheets)
  if (cache.status === 'ready-slices' && cache.slices[name]) {
    return (
      <span
        style={boxStyle}
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#FFF8F0] ${className}`}
        aria-hidden="true"
      >
        <img
          src={cache.slices[name]}
          alt=""
          draggable={false}
          className="h-full w-full object-contain select-none"
        />
      </span>
    );
  }

  // Mode 2: CSS background-position fallback (4x4 square sheet)
  if (cache.status === 'ready-css' && cache.activeSrc) {
    const posX = spec.col * (100 / 3);
    const posY = spec.row * (100 / 3);
    return (
      <span
        style={{
          ...boxStyle,
          backgroundImage: `url('${cache.activeSrc}')`,
          backgroundSize: '400% 400%',
          backgroundPosition: `${posX}% ${posY}%`,
          backgroundRepeat: 'no-repeat',
        }}
        className={`inline-block shrink-0 overflow-hidden rounded-xl bg-[#FFF8F0] ${className}`}
        aria-hidden="true"
      />
    );
  }

  // Mode 3: Seamless Lucide icon fallback while loading or if asset missing
  return (
    <span
      style={boxStyle}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#FFF8F0] ${className}`}
      aria-hidden="true"
    >
      <FallbackIcon
        style={{ width: Math.round(size * 0.58), height: Math.round(size * 0.58), color: spec.fallbackColor }}
        strokeWidth={2}
      />
    </span>
  );
}
