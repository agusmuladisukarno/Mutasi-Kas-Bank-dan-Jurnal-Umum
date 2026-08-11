import React, { useState } from 'react';
import { Building2, ShieldCheck, Database, FileSpreadsheet, Lock, AlertCircle } from 'lucide-react';
import { auth, googleProvider, signInWithPopup } from '../lib/firebase';
import { setCurrentUserAuth } from '../utils/storage';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      setCurrentUserAuth(user.email, user.displayName, user.uid);
      onLoginSuccess();
    } catch (error: any) {
      console.error('Google SSO Error:', error);
      if (error?.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Jendela login ditutup sebelum selesai. Silakan coba lagi.');
      } else if (error?.code === 'auth/popup-blocked') {
        setErrorMsg('Jendela pop-up diblokir oleh browser. Harap izinkan pop-up untuk situs ini.');
      } else {
        setErrorMsg(
          error?.message || 'Gagal masuk dengan Google. Silakan periksa koneksi internet Anda.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl relative z-10">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-slate-950 rounded-2xl shadow-xl shadow-red-950/50 mb-4 border border-slate-800">
            <img src="/app-logo.svg" alt="App Logo" className="w-16 h-16 object-contain" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Mutasi Kas Bank & Jurnal Umum
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Aplikasi Double Pembukuan Sederhana
          </p>
        </div>

        {/* Protection Banner */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 mb-6 text-left">
          <div className="flex items-center gap-2 text-red-400 font-semibold text-xs mb-1">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Akses Terproteksi (SSO Google)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Pengguna baru atau terdaftar wajib masuk menggunakan <strong>Google Single Sign-On (SSO)</strong> untuk mengakses ruang kerja & database pembukuan.
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-6 p-3.5 bg-red-950/80 border border-red-500/50 text-red-200 text-xs rounded-xl flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Google SSO Login Button */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-3.5 px-4 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-60 cursor-pointer text-sm"
          id="btn-google-sso-login"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              <span>Memproses Login Google...</span>
            </div>
          ) : (
            <>
              {/* Google Icon SVG */}
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Masuk dengan Akun Google</span>
            </>
          )}
        </button>

        {/* Feature Highlights */}
        <div className="mt-8 pt-6 border-t border-slate-800 space-y-3 text-left">
          <div className="flex items-center gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Keamanan data dengan Enkripsi SSL & Firebase Cloud</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-400">
            <Database className="w-4 h-4 text-blue-400 shrink-0" />
            <span>Isolasi database multi-tenant otomatis per akun</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-400">
            <FileSpreadsheet className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Laporan Neraca, Laba Rugi, Buku Besar & Ekspor Excel/PDF</span>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-8 text-center text-[11px] text-slate-500">
          Sistem Pembukuan © {new Date().getFullYear()} • Terhubung ke Cloud Live
        </div>
      </div>
    </div>
  );
};
