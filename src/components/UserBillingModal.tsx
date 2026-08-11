import React, { useState, useEffect } from 'react';
import {
  getUserSubscription,
  claimVoucherCode,
  isDeveloperOrEditor,
  getInvoices,
  SubscriptionInvoice,
  DEVELOPER_EMAIL,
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

  const userEmail = currentUserEmail || 'pengguna@gmail.com';

  useEffect(() => {
    if (isOpen) {
      const invs = getInvoices().filter(
        i => i.userEmail.toLowerCase() === userEmail.toLowerCase()
      );
      setUserInvoices(invs);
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
        if (onSubscriptionUpdated) onSubscriptionUpdated();
      }
    }, 400);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-2xl max-w-xl w-full flex flex-col overflow-hidden my-auto">
          {/* Header */}
          <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-600/20 text-blue-400 rounded-xl border border-blue-500/30">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">
                  Informasi Langganan & Klaim Voucher
                </h3>
                <p className="text-xs text-slate-400">
                  Status Akun & Penukaran Kode Aktivasi Layanan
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
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">AKTIFF SAMPAI DENGAN</span>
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

            {/* Voucher Claim Section */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-red-400" />
                <h4 className="font-bold text-sm text-white">Tukar / Klaim Kode Voucher</h4>
              </div>
              <p className="text-xs text-slate-400">
                Punya kode voucher dari pengembang? Masukkan kode di bawah ini untuk memperpanjang masa aktif langganan Anda secara otomatis.
              </p>

              <form onSubmit={handleClaim} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: VCR-3M-A8B9C"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono font-bold tracking-wider placeholder:font-sans placeholder:font-normal placeholder:tracking-normal uppercase focus:outline-none focus:border-red-500"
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
                  Riwayat Tagihan Anda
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
                INFO PEMBAYARAN & BANTUAN PENGENGAMBANG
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
