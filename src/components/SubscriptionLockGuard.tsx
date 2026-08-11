import React, { useState } from 'react';
import { claimVoucherCode, DEVELOPER_EMAIL } from '../utils/billingStorage';
import { Lock, Ticket, CheckCircle2, AlertTriangle, Sparkles, Send, Building2 } from 'lucide-react';

interface SubscriptionLockGuardProps {
  userEmail: string;
  userName?: string;
  activeUntil: string;
  onUnlocked: () => void;
}

export const SubscriptionLockGuard: React.FC<SubscriptionLockGuardProps> = ({
  userEmail,
  userName,
  activeUntil,
  onUnlocked,
}) => {
  const [voucherCode, setVoucherCode] = useState('');
  const [status, setStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;

    setIsSubmitting(true);
    setStatus(null);

    setTimeout(() => {
      const res = claimVoucherCode(voucherCode, userEmail, userName);
      setStatus({ success: res.success, message: res.message });
      setIsSubmitting(false);

      if (res.success) {
        setVoucherCode('');
        setTimeout(() => {
          onUnlocked();
        }, 1200);
      }
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-red-500/30 rounded-2xl shadow-2xl max-w-lg w-full text-white p-6 sm:p-8 space-y-6 relative overflow-hidden">
        {/* Top Decorative Glow */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-red-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-red-600/10 border border-red-500/30 rounded-2xl flex items-center justify-center mx-auto text-red-500 shadow-xl shadow-red-950/50">
            <Lock className="w-8 h-8" />
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Masa Langganan Telah Berakhir
          </h2>

          <p className="text-xs text-slate-300 leading-relaxed">
            Masa aktif pembukuan untuk akun <span className="font-bold text-white font-mono">{userEmail}</span> telah berakhir pada tanggal{' '}
            <span className="font-bold text-red-400">
              {new Date(activeUntil).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>.
          </p>
        </div>

        {/* Voucher Form */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-red-400" />
            <h3 className="font-bold text-xs uppercase tracking-wider text-white">
              Aktivasi Instan dengan Kode Voucher
            </h3>
          </div>

          <p className="text-xs text-slate-400">
            Punya kode voucher dari pengembang? Masukkan kode voucher di bawah ini untuk langsung membuka akses aplikasi.
          </p>

          <form onSubmit={handleClaim} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                placeholder="Contoh: VCR-3M-XXXX"
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono font-bold tracking-wider placeholder:font-sans placeholder:font-normal placeholder:tracking-normal uppercase focus:outline-none focus:border-red-500"
              />

              <button
                type="submit"
                disabled={isSubmitting || !voucherCode.trim()}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isSubmitting ? 'Memproses...' : 'Buka Akses'}</span>
              </button>
            </div>

            {status && (
              <div
                className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                  status.success
                    ? 'bg-emerald-950/80 text-emerald-200 border-emerald-700'
                    : 'bg-red-950/80 text-red-200 border-red-700'
                }`}
              >
                {status.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                )}
                <span>{status.message}</span>
              </div>
            )}
          </form>
        </div>

        {/* Contact info */}
        <div className="pt-2 text-center space-y-2">
          <p className="text-xs text-slate-400">
            Belum memiliki kode voucher? Silakan hubungi pengembang aplikasi:
          </p>
          <div className="flex items-center justify-center gap-3">
            <a
              href={`https://wa.me/?text=Halo%20Pengembang,%20saya%20ingin%20membeli%20voucher%20langganan%20untuk%20email:%20${encodeURIComponent(userEmail)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Hubungi Pengembang Via WhatsApp</span>
            </a>
          </div>
          <p className="text-[10px] text-slate-500 pt-1">
            Email Pengembang: {DEVELOPER_EMAIL}
          </p>
        </div>
      </div>
    </div>
  );
};
