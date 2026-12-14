import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  loginShopUser,
  registerShopUser,
  updateShopUserProfile,
  verifyBearAccount,
  type BearAccount,
  type ShopUser,
  type UserRole,
} from '../lib/supabase';
import { DitaKitIcon } from './DitaKitIcon';
import { BearPrice } from './BearCurrency';

export type AuthModalInitialTab = 'login' | 'register' | 'settings';

interface AuthAccountModalProps {
  isOpen: boolean;
  initialTab: AuthModalInitialTab;
  contextBanner?: string | null;
  currentUser: ShopUser | null;
  onClose: () => void;
  onAuthSuccess: (user: ShopUser) => void;
  onLogout: () => void;
}

export function AuthAccountModal({
  isOpen,
  initialTab,
  contextBanner,
  currentUser,
  onClose,
  onAuthSuccess,
  onLogout,
}: AuthAccountModalProps) {
  const [tab, setTab] = useState<AuthModalInitialTab>(currentUser ? 'settings' : initialTab);

  // Login fields
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register / Settings shared fields
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('BUYER');
  const [shopName, setShopName] = useState('');
  const [bearAccountInput, setBearAccountInput] = useState('');

  // Real-time Bear Account verification state
  const [isVerifyingAccount, setIsVerifyingAccount] = useState(false);
  const [verifiedAccount, setVerifiedAccount] = useState<BearAccount | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setFormSuccess(null);
    setVerifyError(null);

    if (currentUser) {
      setTab('settings');
      setDisplayName(currentUser.display_name);
      setRole(currentUser.role);
      setShopName(currentUser.shop_name ?? '');
      setBearAccountInput(currentUser.linked_bear_account ?? '');
      setVerifiedAccount(null);

      if (currentUser.linked_bear_account) {
        void verifyBearAccount(currentUser.linked_bear_account)
          .then((acc) => {
            if (acc) setVerifiedAccount(acc);
          })
          .catch(() => {});
      }
    } else {
      setTab(initialTab === 'settings' ? 'login' : initialTab);
      setLoginUsername('');
      setLoginPassword('');
      setDisplayName('');
      setUsername('');
      setPassword('');
      setRole('BUYER');
      setShopName('');
      setBearAccountInput('');
      setVerifiedAccount(null);
    }
  }, [isOpen, initialTab, currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleCheckBearAccount = async () => {
    const clean = bearAccountInput.trim().toUpperCase();
    if (!clean) {
      setVerifyError('Masukkan nomor rekening Bear terlebih dahulu (contoh: BR-DITA-0001).');
      setVerifiedAccount(null);
      return;
    }

    setIsVerifyingAccount(true);
    setVerifyError(null);
    setVerifiedAccount(null);

    try {
      const found = await verifyBearAccount(clean);
      if (!found) {
        setVerifyError(`Nomor rekening "${clean}" tidak ditemukan di database E-Banking Bear.`);
      } else {
        setBearAccountInput(found.account_number);
        setVerifiedAccount(found);
      }
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Gagal memeriksa rekening.');
    } finally {
      setIsVerifyingAccount(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      const user = await loginShopUser(loginUsername, loginPassword);
      onAuthSuccess(user);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (role === 'SELLER' && !shopName.trim()) {
      setFormError('Nama Toko wajib diisi untuk akun Penjual.');
      return;
    }

    const cleanBear = bearAccountInput.trim().toUpperCase();
    if (cleanBear && (!verifiedAccount || verifiedAccount.account_number !== cleanBear)) {
      setIsSubmitting(true);
      try {
        const checked = await verifyBearAccount(cleanBear);
        if (!checked) {
          setFormError(`Rekening "${cleanBear}" tidak valid di E-Banking Bear. Periksa kembali.`);
          setIsSubmitting(false);
          return;
        }
        setVerifiedAccount(checked);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Gagal verifikasi rekening.');
        setIsSubmitting(false);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const created = await registerShopUser({
        display_name: displayName,
        username,
        password,
        role,
        shop_name: role === 'SELLER' ? shopName.trim() : shopName.trim() || null,
        linked_bear_account: cleanBear || null,
      });
      onAuthSuccess(created);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mendaftar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setFormError(null);
    setFormSuccess(null);

    if (!displayName.trim()) {
      setFormError('Nama tampilan tidak boleh kosong.');
      return;
    }

    if (role === 'SELLER' && !shopName.trim()) {
      setFormError('Isi Nama Toko untuk mengaktifkan mode Penjual.');
      return;
    }

    const cleanBear = bearAccountInput.trim().toUpperCase();
    if (cleanBear && (!verifiedAccount || verifiedAccount.account_number !== cleanBear)) {
      setIsSubmitting(true);
      try {
        const checked = await verifyBearAccount(cleanBear);
        if (!checked) {
          setFormError(`Nomor rekening "${cleanBear}" tidak ditemukan di E-Banking Bear.`);
          setIsSubmitting(false);
          return;
        }
        setVerifiedAccount(checked);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Gagal verifikasi rekening Bear.');
        setIsSubmitting(false);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const updated = await updateShopUserProfile(currentUser.id, {
        display_name: displayName.trim(),
        role,
        shop_name: shopName.trim() || null,
        linked_bear_account: cleanBear || null,
      });
      onAuthSuccess(updated);
      setFormSuccess('Profil, peran, dan tautan rekening Bear berhasil diperbarui!');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2A1C16]/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#2A1C16]/10 bg-[#FDF8F3] shadow-[0_28px_80px_-20px_rgba(42,28,22,0.45)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#2A1C16]/8 bg-white/85 px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex min-w-0 items-center gap-3">
                <DitaKitIcon name="USER_PROFILE" size={38} />
                <div className="min-w-0">
                  <h2 id="auth-modal-title" className="font-display truncate text-base font-bold text-[#2A1C16] sm:text-lg">
                    {currentUser
                      ? 'Pengaturan Akun & Rekening'
                      : tab === 'login'
                        ? 'Masuk ke Dita Shop'
                        : 'Daftar Akun Dita Shop'}
                  </h2>
                  <p className="truncate text-xs text-[#6E5950]">
                    {currentUser
                      ? `@${currentUser.username} · Ubah peran & rekening kapan saja`
                      : 'Satu akun untuk Belanja & Jualan via BearPay'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal akun"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDF8F3] text-[#2A1C16] hover:bg-[#F1E4D5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
              {contextBanner && !currentUser && (
                <div className="mb-4 rounded-2xl border border-[#F4B852]/40 bg-[#FFF6E0] px-3.5 py-2.5 text-xs font-medium text-[#7A4A0B]">
                  {contextBanner}
                </div>
              )}

              {/* Switch Login / Register when logged out */}
              {!currentUser && (
                <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl border border-[#2A1C16]/8 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('login');
                      setFormError(null);
                    }}
                    className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                      tab === 'login'
                        ? 'bg-[#2A1C16] text-[#FDF8F3]'
                        : 'text-[#6E5950] hover:text-[#2A1C16]'
                    }`}
                  >
                    Masuk Akun
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('register');
                      setFormError(null);
                    }}
                    className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                      tab === 'register'
                        ? 'bg-[#2A1C16] text-[#FDF8F3]'
                        : 'text-[#6E5950] hover:text-[#2A1C16]'
                    }`}
                  >
                    Daftar Baru
                  </button>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-2xl border border-[#F28482]/40 bg-[#FFF1F0] p-3 text-xs text-[#9F3634]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="mb-4 flex items-start gap-2 rounded-2xl border border-[#22C55E]/35 bg-[#EAFBF0] p-3 text-xs font-medium text-[#15803D]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* LOGIN FORM */}
              {!currentUser && tab === 'login' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#2A1C16]">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="contoh: dita_store"
                      className="w-full rounded-2xl border border-[#2A1C16]/15 bg-white px-4 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#2A1C16]">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan password Anda"
                      className="w-full rounded-2xl border border-[#2A1C16]/15 bg-white px-4 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2A1C16] px-5 py-2.5 text-sm font-bold text-[#FDF8F3] transition-colors hover:bg-[#3E2A22] disabled:opacity-65"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Masuk Sekarang</span>
                  </button>
                </form>
              )}

              {/* REGISTER OR SETTINGS FORM */}
              {(tab === 'register' || currentUser) && (
                <form
                  onSubmit={currentUser ? handleUpdateProfileSubmit : handleRegisterSubmit}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#2A1C16]">
                      Nama Tampilan
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="contoh: Dita Aurelia"
                      className="w-full rounded-2xl border border-[#2A1C16]/15 bg-white px-4 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                    />
                  </div>

                  {!currentUser && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#2A1C16]">
                          Username
                        </label>
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                          placeholder="dita_shop"
                          className="w-full rounded-2xl border border-[#2A1C16]/15 bg-white px-3.5 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#2A1C16]">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={4}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min. 4 karakter"
                          className="w-full rounded-2xl border border-[#2A1C16]/15 bg-white px-3.5 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Role Selector */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#2A1C16]">
                      Peran Akun (Bisa Diubah Kapan Saja)
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRole('BUYER')}
                        className={`flex items-center gap-2.5 rounded-2xl border-2 bg-white p-3 text-left transition-all ${
                          role === 'BUYER'
                            ? 'border-[#F28482] shadow-xs'
                            : 'border-[#2A1C16]/10 hover:border-[#2A1C16]/25'
                        }`}
                      >
                        <DitaKitIcon name="BUYER_BAG" size={32} />
                        <div>
                          <span className="block text-xs font-bold text-[#2A1C16]">Pembeli</span>
                          <span className="text-[11px] text-[#6E5950]">Belanja &amp; koleksi</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRole('SELLER')}
                        className={`flex items-center gap-2.5 rounded-2xl border-2 bg-white p-3 text-left transition-all ${
                          role === 'SELLER'
                            ? 'border-[#F4B852] shadow-xs'
                            : 'border-[#2A1C16]/10 hover:border-[#2A1C16]/25'
                        }`}
                      >
                        <DitaKitIcon name="SELLER_STUDIO" size={32} />
                        <div>
                          <span className="block text-xs font-bold text-[#2A1C16]">Penjual</span>
                          <span className="text-[11px] text-[#6E5950]">Buka toko &amp; jual</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Shop Name (Shown when SELLER or already has shop name) */}
                  {role === 'SELLER' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#2A1C16]">
                        Nama Toko Penjual
                      </label>
                      <input
                        type="text"
                        required={role === 'SELLER'}
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="contoh: Dita Creative Studio"
                        className="w-full rounded-2xl border border-[#2A1C16]/15 bg-white px-4 py-2.5 text-sm text-[#2A1C16] placeholder:text-[#A38F85] focus:border-[#F4B852] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Link E-Banking Bear Account with Real-Time Verification */}
                  <div className="rounded-2xl border border-[#F4B852]/35 bg-white p-3.5">
                    <div className="flex items-center gap-2">
                      <DitaKitIcon name="LINKED_BANK" size={26} />
                      <div>
                        <label className="block text-xs font-bold text-[#2A1C16]">
                          Rekening E-Banking Bear {role === 'SELLER' ? '(Penerima Dana)' : '(Opsional)'}
                        </label>
                        <p className="text-[11px] text-[#6E5950]">
                          Format: BR-XXXX-XXXX · Pembayaran pembeli otomatis masuk ke sini
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={bearAccountInput}
                        onChange={(e) => {
                          setBearAccountInput(e.target.value.toUpperCase());
                          setVerifiedAccount(null);
                          setVerifyError(null);
                        }}
                        placeholder="BR-DITA-0001"
                        className="min-w-0 flex-1 rounded-xl border border-[#2A1C16]/15 bg-[#FDF8F3] px-3 py-2 font-mono text-xs font-bold tracking-wider text-[#2A1C16] uppercase placeholder:font-sans placeholder:font-normal placeholder:normal-case focus:border-[#F4B852] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCheckBearAccount}
                        disabled={isVerifyingAccount}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F4B852] px-3.5 py-2 text-xs font-bold text-[#2A1C16] transition-colors hover:bg-[#E7A83B] disabled:opacity-65 whitespace-nowrap"
                      >
                        {isVerifyingAccount ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Search className="h-3.5 w-3.5" />
                        )}
                        <span>Cek Rekening</span>
                      </button>
                    </div>

                    {verifiedAccount && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#22C55E]/30 bg-[#EAFBF0] px-3 py-2 text-xs text-[#15803D]">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                          <span>
                            Terhubung ke: <strong>{verifiedAccount.full_name}</strong> (@
                            {verifiedAccount.username})
                          </span>
                        </div>
                        <BearPrice
                          amount={verifiedAccount.balance}
                          size="xs"
                          className="shrink-0 text-[#15803D]"
                        />
                      </div>
                    )}

                    {verifyError && (
                      <p className="mt-2 text-xs font-medium text-[#B84341]">{verifyError}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2A1C16] px-5 py-2.5 text-sm font-bold text-[#FDF8F3] transition-colors hover:bg-[#3E2A22] disabled:opacity-65"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{currentUser ? 'Simpan Perubahan Akun' : 'Buat Akun Sekarang'}</span>
                  </button>

                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => {
                        onLogout();
                        onClose();
                      }}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#F28482]/40 bg-[#FFF3F2] px-5 py-2 text-xs font-bold text-[#B84341] transition-colors hover:bg-[#FCE3E1]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Keluar dari Akun</span>
                    </button>
                  )}
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
