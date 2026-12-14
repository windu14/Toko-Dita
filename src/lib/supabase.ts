import { createClient } from '@supabase/supabase-js';
import type { ThumbnailThemeKey } from '../data/themes';

const DEFAULT_SUPABASE_API_URL = 'https://erzlbtwvyffbqdwfaemw.supabase.co/rest/v1/';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_MIxg5JgxOeBnyj3t0PTOrg_5vHENFz7';

function normalizeSupabaseProjectUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export const SUPABASE_REST_URL = `${normalizeSupabaseProjectUrl(
  import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_API_URL,
)}/rest/v1/`;

export const SUPABASE_URL = normalizeSupabaseProjectUrl(
  import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_API_URL,
);

export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export type UserRole = 'BUYER' | 'SELLER';

export interface BearAccount {
  account_number: string;
  full_name: string;
  username: string;
  balance: number;
}

export interface ShopUser {
  id: string;
  username: string;
  password?: string;
  display_name: string;
  role: UserRole;
  shop_name: string | null;
  linked_bear_account: string | null;
  created_at: string;
}

export interface ShopProduct {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  product_format: string;
  benefits: string[];
  price_bear: number;
  original_price_bear: number | null;
  is_unlimited: boolean;
  stock_qty: number | null;
  thumbnail_theme: ThumbnailThemeKey | string;
  thumbnail_url: string | null;
  delivery_content: string;
  is_active: boolean;
  sold_count: number;
  created_at: string;
}

export interface SellerPublicInfo {
  id: string;
  display_name: string;
  username: string;
  shop_name: string | null;
  linked_bear_account: string | null;
}

export interface ShopProductWithSeller extends ShopProduct {
  seller: SellerPublicInfo | null;
}

export interface EconomySnapshot {
  max_supply: number;
  vault_balance: number;
  circulating_supply: number;
  current_rate_idr: number;
  circulating_idr_value: number;
}

export interface BearInvoice {
  id: string;
  payment_code: string;
  merchant_account: string;
  merchant_name: string;
  product_id: string;
  product_name: string;
  amount_bear: number;
  rate_idr_at_create: number;
  status: string;
  payer_account: string | null;
  buyer_shop_user_id: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface ProductMutationInput {
  title: string;
  description: string;
  product_format: string;
  benefits: string[];
  price_bear: number;
  original_price_bear: number | null;
  is_unlimited: boolean;
  stock_qty: number | null;
  thumbnail_theme: string;
  thumbnail_url: string | null;
  delivery_content: string;
  is_active?: boolean;
}

function normalizeBenefits(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      return raw
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function normalizeProduct(row: Record<string, unknown>): ShopProduct {
  return {
    id: String(row.id),
    seller_id: String(row.seller_id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    product_format: String(row.product_format ?? 'Digital File'),
    benefits: normalizeBenefits(row.benefits),
    price_bear: Number(row.price_bear ?? 0),
    original_price_bear:
      row.original_price_bear !== null && row.original_price_bear !== undefined
        ? Number(row.original_price_bear)
        : null,
    is_unlimited: Boolean(row.is_unlimited ?? true),
    stock_qty:
      row.stock_qty !== null && row.stock_qty !== undefined ? Number(row.stock_qty) : null,
    thumbnail_theme: String(row.thumbnail_theme ?? 'warm_cream'),
    thumbnail_url: row.thumbnail_url ? String(row.thumbnail_url) : null,
    delivery_content: String(row.delivery_content ?? ''),
    is_active: Boolean(row.is_active ?? true),
    sold_count: Number(row.sold_count ?? 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function normalizeInvoice(row: Record<string, unknown>): BearInvoice {
  return {
    id: String(row.id),
    payment_code: String(row.payment_code ?? ''),
    merchant_account: String(row.merchant_account ?? ''),
    merchant_name: String(row.merchant_name ?? ''),
    product_id: String(row.product_id ?? ''),
    product_name: String(row.product_name ?? ''),
    amount_bear: Number(row.amount_bear ?? 0),
    rate_idr_at_create: Number(row.rate_idr_at_create ?? 0),
    status: String(row.status ?? 'PENDING'),
    payer_account: row.payer_account ? String(row.payer_account) : null,
    buyer_shop_user_id: row.buyer_shop_user_id ? String(row.buyer_shop_user_id) : null,
    paid_at: row.paid_at ? String(row.paid_at) : null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

// ==========================================
// 1. LIVE ECONOMY & E-BANKING BEAR ACCOUNTS
// ==========================================

export async function fetchEconomySnapshot(): Promise<EconomySnapshot> {
  const { data, error } = await supabase.rpc('get_economy_snapshot');
  if (error) {
    throw new Error(error.message || 'Gagal mengambil kurs Bear live dari Supabase.');
  }

  const record = Array.isArray(data) ? data[0] : data;
  if (!record || typeof record.current_rate_idr === 'undefined') {
    throw new Error('Data kurs Bear tidak ditemukan.');
  }

  return {
    max_supply: Number(record.max_supply ?? 0),
    vault_balance: Number(record.vault_balance ?? 0),
    circulating_supply: Number(record.circulating_supply ?? 0),
    current_rate_idr: Number(record.current_rate_idr ?? 0),
    circulating_idr_value: Number(record.circulating_idr_value ?? 0),
  };
}

export async function verifyBearAccount(accountNumber: string): Promise<BearAccount | null> {
  const clean = accountNumber.trim().toUpperCase();
  if (!clean) return null;

  const { data, error } = await supabase
    .from('accounts')
    .select('account_number, full_name, username, balance')
    .eq('account_number', clean)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Gagal memeriksa rekening E-Banking Bear.');
  }
  if (!data) return null;

  return {
    account_number: String(data.account_number),
    full_name: String(data.full_name ?? ''),
    username: String(data.username ?? ''),
    balance: Number(data.balance ?? 0),
  };
}

// ==========================================
// 2. SHOP USERS (AUTH, PROFILE, ROLE SWITCH)
// ==========================================

export async function loginShopUser(username: string, password: string): Promise<ShopUser> {
  const cleanUsername = username.trim().toLowerCase();
  const { data, error } = await supabase
    .from('shop_users')
    .select('id, username, display_name, role, shop_name, linked_bear_account, created_at')
    .ilike('username', cleanUsername)
    .eq('password', password)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Gagal masuk ke akun Dita Shop.');
  }
  if (!data) {
    throw new Error('Username atau password tidak sesuai.');
  }

  return {
    ...data,
    role: data.role === 'SELLER' ? 'SELLER' : 'BUYER',
  } as ShopUser;
}

export async function registerShopUser(input: {
  display_name: string;
  username: string;
  password: string;
  role: UserRole;
  shop_name: string | null;
  linked_bear_account: string | null;
}): Promise<ShopUser> {
  const cleanUsername = input.username.trim().toLowerCase();
  if (!cleanUsername || !input.display_name.trim() || !input.password) {
    throw new Error('Nama tampilan, username, dan password wajib diisi.');
  }

  // Check duplicate username
  const { data: existing } = await supabase
    .from('shop_users')
    .select('id')
    .ilike('username', cleanUsername)
    .maybeSingle();

  if (existing) {
    throw new Error(`Username "@${cleanUsername}" sudah terdaftar. Silakan gunakan username lain.`);
  }

  const { data, error } = await supabase
    .from('shop_users')
    .insert({
      username: cleanUsername,
      password: input.password,
      display_name: input.display_name.trim(),
      role: input.role,
      shop_name: input.shop_name?.trim() || null,
      linked_bear_account: input.linked_bear_account?.trim().toUpperCase() || null,
    })
    .select('id, username, display_name, role, shop_name, linked_bear_account, created_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal mendaftarkan akun baru.');
  }

  return {
    ...data,
    role: data.role === 'SELLER' ? 'SELLER' : 'BUYER',
  } as ShopUser;
}

export async function fetchShopUserById(userId: string): Promise<ShopUser | null> {
  const { data, error } = await supabase
    .from('shop_users')
    .select('id, username, display_name, role, shop_name, linked_bear_account, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;

  return {
    ...data,
    role: data.role === 'SELLER' ? 'SELLER' : 'BUYER',
  } as ShopUser;
}

export async function updateShopUserProfile(
  userId: string,
  updates: {
    display_name: string;
    role: UserRole;
    shop_name: string | null;
    linked_bear_account: string | null;
  },
): Promise<ShopUser> {
  const { data, error } = await supabase
    .from('shop_users')
    .update({
      display_name: updates.display_name.trim(),
      role: updates.role,
      shop_name: updates.shop_name?.trim() || null,
      linked_bear_account: updates.linked_bear_account?.trim().toUpperCase() || null,
    })
    .eq('id', userId)
    .select('id, username, display_name, role, shop_name, linked_bear_account, created_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal memperbarui profil akun.');
  }

  return {
    ...data,
    role: data.role === 'SELLER' ? 'SELLER' : 'BUYER',
  } as ShopUser;
}

// ==========================================
// 3. SHOP PRODUCTS (STOREFRONT & SELLER CRUD)
// ==========================================

export async function fetchActiveMarketplaceProducts(): Promise<ShopProductWithSeller[]> {
  const { data: productRows, error } = await supabase
    .from('shop_products')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Gagal memuat katalog produk dari database.');
  }

  const products = (productRows ?? []).map((row) => normalizeProduct(row as Record<string, unknown>));
  if (products.length === 0) return [];

  const sellerIds = Array.from(new Set(products.map((p) => p.seller_id).filter(Boolean)));
  const sellerMap = new Map<string, SellerPublicInfo>();

  if (sellerIds.length > 0) {
    const { data: sellers } = await supabase
      .from('shop_users')
      .select('id, display_name, username, shop_name, linked_bear_account')
      .in('id', sellerIds);

    (sellers ?? []).forEach((s) => {
      sellerMap.set(String(s.id), {
        id: String(s.id),
        display_name: String(s.display_name ?? ''),
        username: String(s.username ?? ''),
        shop_name: s.shop_name ? String(s.shop_name) : null,
        linked_bear_account: s.linked_bear_account ? String(s.linked_bear_account) : null,
      });
    });
  }

  return products.map((product) => ({
    ...product,
    seller: sellerMap.get(product.seller_id) ?? null,
  }));
}

export async function fetchSellerProducts(sellerId: string): Promise<ShopProduct[]> {
  const { data, error } = await supabase
    .from('shop_products')
    .select('*')
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Gagal memuat daftar produk toko.');
  }

  return (data ?? []).map((row) => normalizeProduct(row as Record<string, unknown>));
}

export async function createShopProduct(
  sellerId: string,
  input: ProductMutationInput,
): Promise<ShopProduct> {
  const { data, error } = await supabase
    .from('shop_products')
    .insert({
      seller_id: sellerId,
      title: input.title.trim(),
      description: input.description.trim(),
      product_format: input.product_format,
      benefits: input.benefits,
      price_bear: input.price_bear,
      original_price_bear: input.original_price_bear,
      is_unlimited: input.is_unlimited,
      stock_qty: input.is_unlimited ? null : input.stock_qty,
      thumbnail_theme: input.thumbnail_theme,
      thumbnail_url: input.thumbnail_url?.trim() || null,
      delivery_content: input.delivery_content.trim(),
      is_active: input.is_active ?? true,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal menyimpan produk baru.');
  }

  return normalizeProduct(data as Record<string, unknown>);
}

export async function updateShopProduct(
  productId: string,
  sellerId: string,
  input: ProductMutationInput,
): Promise<ShopProduct> {
  const { data, error } = await supabase
    .from('shop_products')
    .update({
      title: input.title.trim(),
      description: input.description.trim(),
      product_format: input.product_format,
      benefits: input.benefits,
      price_bear: input.price_bear,
      original_price_bear: input.original_price_bear,
      is_unlimited: input.is_unlimited,
      stock_qty: input.is_unlimited ? null : input.stock_qty,
      thumbnail_theme: input.thumbnail_theme,
      thumbnail_url: input.thumbnail_url?.trim() || null,
      delivery_content: input.delivery_content.trim(),
      ...(typeof input.is_active === 'boolean' ? { is_active: input.is_active } : {}),
    })
    .eq('id', productId)
    .eq('seller_id', sellerId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal memperbarui produk.');
  }

  return normalizeProduct(data as Record<string, unknown>);
}

export async function toggleShopProductActive(
  productId: string,
  sellerId: string,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('shop_products')
    .update({ is_active: isActive })
    .eq('id', productId)
    .eq('seller_id', sellerId);

  if (error) {
    throw new Error(error.message || 'Gagal mengubah status aktif produk.');
  }
}

export async function deleteShopProduct(productId: string, sellerId: string): Promise<void> {
  const { error } = await supabase
    .from('shop_products')
    .delete()
    .eq('id', productId)
    .eq('seller_id', sellerId);

  if (error) {
    throw new Error(error.message || 'Gagal menghapus produk.');
  }
}

// ==========================================
// 4. BEARPAY INVOICES (CHECKOUT, ORDERS, COLLECTION)
// ==========================================

export async function createBearInvoice(params: {
  merchantAccount: string;
  merchantName: string;
  productId: string;
  productName: string;
  amountBear: number;
  buyerShopUserId: string;
}): Promise<BearInvoice> {
  const { data, error } = await supabase.rpc('create_bear_invoice', {
    p_merchant_account: params.merchantAccount,
    p_merchant_name: params.merchantName,
    p_product_id: params.productId,
    p_product_name: params.productName,
    p_amount_bear: params.amountBear,
    p_buyer_shop_user_id: params.buyerShopUserId,
  });

  if (error) {
    throw new Error(error.message || 'Gagal membuat tagihan BearPay.');
  }

  const invoice = Array.isArray(data) ? data[0] : data;
  if (!invoice || !invoice.id || !invoice.payment_code) {
    throw new Error('Respons tagihan BearPay tidak valid.');
  }

  return normalizeInvoice(invoice as Record<string, unknown>);
}

export async function fetchInvoiceById(invoiceId: string): Promise<BearInvoice | null> {
  const { data, error } = await supabase
    .from('merchant_invoices')
    .select('*')
    .eq('id', invoiceId)
    .maybeSingle();

  if (error || !data) return null;
  return normalizeInvoice(data as Record<string, unknown>);
}

export async function fetchSellerInvoices(merchantAccount: string): Promise<BearInvoice[]> {
  const clean = merchantAccount.trim().toUpperCase();
  if (!clean) return [];

  const { data, error } = await supabase
    .from('merchant_invoices')
    .select('*')
    .eq('merchant_account', clean)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message || 'Gagal memuat riwayat pesanan masuk.');
  }

  return (data ?? []).map((row) => normalizeInvoice(row as Record<string, unknown>));
}

export interface BuyerCollectionItem {
  invoice: BearInvoice;
  product: ShopProduct | null;
}

export async function fetchBuyerCollection(user: ShopUser): Promise<BuyerCollectionItem[]> {
  const { data: invoiceRows, error } = await supabase
    .from('merchant_invoices')
    .select('*')
    .eq('buyer_shop_user_id', user.id)
    .eq('status', 'PAID')
    .order('paid_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Gagal memuat koleksi produk Anda.');
  }

  const invoices = (invoiceRows ?? []).map((row) => normalizeInvoice(row as Record<string, unknown>));
  if (invoices.length === 0) return [];

  const productIds = Array.from(new Set(invoices.map((inv) => inv.product_id).filter(Boolean)));
  const productMap = new Map<string, ShopProduct>();

  if (productIds.length > 0) {
    const { data: prodRows } = await supabase
      .from('shop_products')
      .select('*')
      .in('id', productIds);

    (prodRows ?? []).forEach((row) => {
      const normalized = normalizeProduct(row as Record<string, unknown>);
      productMap.set(normalized.id, normalized);
    });
  }

  const userBearAcc = user.linked_bear_account?.trim().toUpperCase() || null;

  // Strictly exclude products belonging to the user's own store (seller_id === user.id or merchant_account === user's Bear account)
  return invoices
    .map((invoice) => ({
      invoice,
      product: productMap.get(invoice.product_id) ?? null,
    }))
    .filter(({ invoice, product }) => {
      if (product && product.seller_id === user.id) return false;
      if (userBearAcc && invoice.merchant_account.trim().toUpperCase() === userBearAcc) {
        return false;
      }
      return true;
    });
}
