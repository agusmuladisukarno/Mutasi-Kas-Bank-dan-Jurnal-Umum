import React, { useState, useEffect } from 'react';
import {
  getUserSubscription,
  claimVoucherCode,
  isDeveloperOrEditor,
  getInvoices,
  SubscriptionInvoice,
  createSelfServiceBillingAndVoucher,
} from '../utils/billingStorage';
import {
  Ticket,
  CheckCircle2,
  AlertTriangle,
  X,
  CreditCard,
  Send,
  Sparkles,
  Calendar,
  Building2,
  Info,
  Clock,
  Printer,
  PlusCircle,
  FileText,
  Gift,
} from 'lucide-react';
import { InvoicePrintModal } from './InvoicePrintModal';

interface UserBillingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail?: string;
  currentUserName?: string;
  onSubscriptionUpdated?: () => void;
}

export const UserBillingModal: React.FC<UserBillingModalProps> = ({
  isOpen,
  onClose,
  currentUserEmail,
  currentUserName,
  onSubscriptionUpdated,
}) => {
  const [voucherInput, setVoucherInput] = useState('');
  const [claimStatus, setClaimStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userInvoices, setUserInvoices] = useState<SubscriptionInvoice[]>([]);
  const [selectedPrintInv, setSelectedPrintInv] = useState<SubscriptionInvoice | null>(null);

  // Self Service Billing State
  const [selectedMonths, setSelectedMonths] = useState<number>(1);
  const [pricePerMonth, setPricePerMonth] = useState<number>(50000);
  const [isFreeVoucherMode, setIsFreeVoucherMode] = useState<boolean>(false);
  const [selfBillingStatus, setSelfBillingStatus] = useState<{
    success: boolean;
    message: string;
    invoice?: SubscriptionInvoice;
    voucherCode?: string;
  } | null>(null);

  const userEmail = currentUserEmail || 'pengguna@gmail.com';

  const reloadInvoices = () => {
    const invs = getInvoices().filter(
      i => i.userEmail.toLowerCase() === userEmail.toLowerCase()
    );
    setUserInvoices(invs);
  };

  useEffect(() => {
    if (isOpen) {
      reloadInvoices();
    }
  }, [isOpen, userEmail]);

  if (!isOpen) return null;

  const isDevOrEditor = isDeveloperOrEditor(userEmail);
  const sub = getUserSubscription(userEmail, currentUserName);

  const todayStr = new Date().toISOString().split('T')[0];
  const isActive = sub.activeUntil >= todayStr || isDevOrEditor;

  // Calculate remaining days
  const today = new Date();
  const untilDate = new Date(sub.activeUntil);
  const diffTime = untilDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherInput.trim()) return;

    setIsSubmitting(true);
    setClaimStatus(null);

    setTimeout(() => {
      const res = claimVoucherCode(voucherInput, userEmail, currentUserName);
      setClaimStatus({ success: res.success, message: res.message });
      setIsSubmitting(false);

      if (res.success) {
        setVoucherInput('');
        reloadInvoices();
        if (onSubscriptionUpdated) onSubscriptionUpdated();
      }
    }, 400);
  };

  const handleGenerateSelfBilling = (freeMode: boolean = false) => {
    setIsSubmitting(true);
    setSelfBillingStatus(null);

    const targetMonths = freeMode ? 1 : selectedMonths;
    const targetRate = freeMode ? 0 : pricePerMonth;

    setTimeout(() => {
      const res = createSelfServiceBillingAndVoucher({
        userEmail,
        userName: currentUserName,
        months: targetMonths,
        pricePerMonth: targetRate,
        autoClaimVoucher: freeMode,
      });

      reloadInvoices();
      if (onSubscriptionUpdated) onSubscriptionUpdated();

      if (freeMode) {
        setSelfBillingStatus({
          success: true,
          message: `Selamat! Voucher Gratis 1 Bulan berhasil diklaim secara mandiri. Masa aktif diperpanjang sampai ${new Date(res.claimResult?.newActiveUntil || '').toLocaleDateString('id-ID')}.`,
          invoice: res.invoice,
          voucherCode: res.voucher?.code,
        });
      } else {
        setSelfBillingStatus({
          success: true,
          message: `Billing/Tagihan #${res.invoice.id} berhasil dibuat. Bonus Kode Voucher Anda: ${res.voucher?.code}`,
          invoice: res.invoice,
          voucherCode: res.voucher?.code,
        });
      }

      setIsSubmitting(false);
    }, 450);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-2xl max-w-2xl w-full flex flex-col overflow-hidden my-auto">
          {/* Header */}
          <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-600/20 text-blue-400 rounded-xl border border-blue-500/30">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">
                  Informasi Langganan & Billing Mandiri
                </h3>
                <p className="text-xs text-slate-400">
                  Buat Tagihan Sendiri & Klaim Voucher Gratis Bulanan
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6 overflow-y-auto max-h-[80vh]">
            {/* Status Card */}
            <div className={`p-5 rounded-2xl border ${
              isActive
                ? 'bg-emerald-950/40 border-emerald-800/80'
                : 'bg-red-950/40 border-red-800/80'
            }`}>
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    STATUS AKUN SAAT INI
                  </span>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-white">
                      {isDevOrEditor
                        ? 'Pengembang System (Akses Unlimited)'
                        : sub.planName || 'Langganan Standar'}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-300">
                    Pengguna: <span className="font-semibold text-white">{userEmail}</span>
                  </p>
                </div>

                <div>
                  {isActive ? (
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      AKTIF
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 text-xs font-bold inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                      KADALUARSA
                    </span>
                  )}
                </div>
              </div>

              {!isDevOrEditor && (
                <div className="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">AKTIF SAMPAI DENGAN</span>
                    <span className="font-bold text-white text-sm">
                      {new Date(sub.activeUntil).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">SISA MASA AKTIF</span>
                    <span className={`font-bold text-sm ${diffDays > 7 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {diffDays > 0 ? `${diffDays} Hari Lagi` : 'Telah Berakhir'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Self-Service Billing & Monthly Voucher Generator */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-emerald-400" />
                  <h4 className="font-bold text-sm text-white">Buat Billing / Tagihan Mandiri</h4>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                  Dapat Bonus Voucher
                </span>
              </div>

              <p className="text-xs text-slate-400">
                Pilih periode langganan Anda. Setiap pembuatan billing mandiri secara otomatis menghasilkan <b>Bonus Kode Voucher</b> perpanjangan masa aktif.
              </p>

              {/* Package selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { months: 1, label: '1 Bulan', price: 50000 },
                  { months: 3, label: '3 Bulan', price: 45000 },
                  { months: 6, label: '6 Bulan', price: 40000 },
                  { months: 12, label: '12 Bulan', price: 35000 },
                ].map((item) => (
                  <button
                    key={item.months}
                    type="button"
                    onClick={() => {
                      setSelectedMonths(item.months);
                      setPricePerMonth(item.price);
                      setIsFreeVoucherMode(false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedMonths === item.months && !isFreeVoucherMode
                        ? 'bg-blue-900/40 border-blue-500 text-white shadow-md ring-1 ring-blue-500/30'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-bold block text-sm">{item.label}</span>
                    <span className="text-[10px] text-blue-300 block font-mono mt-0.5">
                      Rp {(item.months * item.price).toLocaleString('id-ID')}
                    </span>
                  </button>
                ))}
              </div>

              {/* Special Monthly Free Voucher Claim Button */}
              <div className="p-3 bg-gradient-to-r from-amber-950/40 to-emerald-950/40 border border-amber-500/30 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-500/20 text-amber-300 rounded-lg shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-white block">Program Voucher Gratis Bulanan (Rp 0)</span>
                    <span className="text-[10px] text-slate-300 block">
                      Klaim voucher gratis 1 bulan langsung tiap buat billing
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleGenerateSelfBilling(true)}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-500 hover:to-emerald-500 text-white font-bold rounded-lg text-xs transition-all shadow-md flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Klaim 1 Bulan Gratis</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="text-xs text-slate-300">
                  Total Tagihan Mandiri:{' '}
                  <span className="font-bold font-mono text-emerald-400 text-sm">
                    Rp {(selectedMonths * pricePerMonth).toLocaleString('id-ID')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleGenerateSelfBilling(false)}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-4 h-4" />
                  <span>Buat Tagihan & Dapatkan Voucher</span>
                </button>
              </div>

              {selfBillingStatus && (
                <div className="p-3.5 bg-slate-900 border border-slate-700 rounded-xl space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selfBillingStatus.message}</span>
                  </div>

                  {selfBillingStatus.voucherCode && (
                    <div className="mt-2 p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-sans">KODE VOUCHER ANDA:</span>
                        <span className="font-mono font-extrabold text-amber-300 text-sm tracking-wider">
                          {selfBillingStatus.voucherCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setVoucherInput(selfBillingStatus.voucherCode || '');
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold rounded-md transition-colors"
                      >
                        Tempel ke Klaim
                      </button>
                    </div>
                  )}

                  {selfBillingStatus.invoice && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedPrintInv(selfBillingStatus.invoice || null)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak / Lihat Invoice</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Manual Voucher Claim Form */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-red-400" />
                <h4 className="font-bold text-sm text-white">Tukar / Klaim Kode Voucher Manual</h4>
              </div>
              <p className="text-xs text-slate-400">
                Punya kode voucher dari pengembang atau hasil buatan billing? Masukkan kode di bawah ini untuk memperpanjang masa aktif.
              </p>

              <form onSubmit={handleClaim} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: VCR-1M-A8B9C"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono font-bold tracking-wider uppercase focus:outline-none focus:border-red-500"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting || !voucherInput.trim()}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isSubmitting ? 'Memproses...' : 'Tukar Voucher'}</span>
                  </button>
                </div>

                {claimStatus && (
                  <div className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                    claimStatus.success
                      ? 'bg-emerald-950/60 text-emerald-200 border-emerald-800'
                      : 'bg-red-950/60 text-red-200 border-red-800'
                  }`}>
                    {claimStatus.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    )}
                    <span>{claimStatus.message}</span>
                  </div>
                )}
              </form>
            </div>

            {/* Invoices List if any */}
            {userInvoices.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-bold text-xs text-slate-300 uppercase tracking-wider">
                  Riwayat Billing / Tagihan Anda
                </h4>
                <div className="space-y-2">
                  {userInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-white block">{inv.id}</span>
                        <span className="text-[10px] text-slate-400 block">
                          {inv.periodMonths} Bulan • Rp {inv.amount.toLocaleString('id-ID')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {inv.status === 'PAID' ? (
                          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold rounded-md">
                            LUNAS
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[10px] font-bold rounded-md">
                            BELUM LUNAS
                          </span>
                        )}

                        <button
                          onClick={() => setSelectedPrintInv(inv)}
                          className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition-colors cursor-pointer"
                          title="Lihat Invoice"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contact Developer / Bank Info */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
              <span className="font-bold text-white block uppercase tracking-wider text-[10px] text-slate-400">
                INFO PEMBAYARAN & BANTUAN PENGEMBANG
              </span>
              <p className="text-slate-300">
                Untuk perpanjangan langganan atau pembelian voucher resmi, Anda dapat menghubungi pengembang:
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <span className="font-semibold text-white">srimuladi.agus@gmail.com</span>
                <a
                  href={`https://wa.me/?text=Halo%20Pengembang,%20saya%20ingin%20perpanjang%20langganan%20aplikasi%20pembukuan%20untuk%20email:%20${encodeURIComponent(userEmail)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Hubungi Pengembang</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <InvoicePrintModal
        invoice={selectedPrintInv}
        onClose={() => setSelectedPrintInv(null)}
      />
    </>
  );
};
