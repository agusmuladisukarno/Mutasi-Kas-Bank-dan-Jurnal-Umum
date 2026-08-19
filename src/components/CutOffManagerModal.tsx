import React, { useState, useEffect } from 'react';
import {
  Lock,
  Unlock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  X,
  FileSpreadsheet,
  Info,
  ShieldCheck,
  Clock,
  History,
  TrendingUp,
  RotateCcw,
} from 'lucide-react';
import { DatabaseMeta, Transaction } from '../types';
import {
  updateDatabaseCutOff,
  getCutOffStatistics,
  canUserEditDatabaseContent,
  getCurrentUserEmail,
  getCurrentUserName,
} from '../utils/storage';
import { syncDatabaseMetaToCloud } from '../utils/firestoreSync';

interface CutOffManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  databaseMeta?: DatabaseMeta | null;
  transactions: Transaction[];
  currentUserEmail?: string | null;
  currentUserName?: string | null;
  onCutOffUpdated: (updatedDb: DatabaseMeta) => void;
  onOpenReportAtCutOff?: (cutOffDate: string) => void;
}

export const CutOffManagerModal: React.FC<CutOffManagerModalProps> = ({
  isOpen,
  onClose,
  databaseMeta,
  transactions,
  currentUserEmail,
  currentUserName,
  onCutOffUpdated,
  onOpenReportAtCutOff,
}) => {
  const [isEnabled, setIsEnabled] = useState<boolean>(false);
  const [cutOffDate, setCutOffDate] = useState<string>('');
  const [cutOffNote, setCutOffNote] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canManage = canUserEditDatabaseContent(databaseMeta, currentUserEmail);

  useEffect(() => {
    if (databaseMeta) {
      setIsEnabled(Boolean(databaseMeta.cutOffEnabled));
      // Default to database cutOffDate, or last day of previous month if not set
      if (databaseMeta.cutOffDate) {
        setCutOffDate(databaseMeta.cutOffDate.slice(0, 10));
      } else {
        const now = new Date();
        const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        setCutOffDate(prevMonthEnd.toISOString().split('T')[0]);
      }
      setCutOffNote(databaseMeta.cutOffNote || '');
    }
  }, [databaseMeta, isOpen]);

  if (!isOpen || !databaseMeta) return null;

  // Calculate live statistics based on currently chosen cutoff date in modal
  const stats = getCutOffStatistics(transactions, cutOffDate, isEnabled);

  // Preset Date Helpers
  const applyPreset = (preset: 'LAST_MONTH_END' | 'LAST_QUARTER_END' | 'LAST_YEAR_END' | 'TODAY') => {
    const now = new Date();
    let target = new Date();

    switch (preset) {
      case 'LAST_MONTH_END':
        target = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
      case 'LAST_QUARTER_END': {
        const currentMonth = now.getMonth(); // 0 to 11
        const quarter = Math.floor(currentMonth / 3);
        // End of previous quarter
        target = new Date(now.getFullYear(), quarter * 3, 0);
        break;
      }
      case 'LAST_YEAR_END':
        target = new Date(now.getFullYear() - 1, 11, 31);
        break;
      case 'TODAY':
        target = now;
        break;
    }

    const dateStr = target.toISOString().split('T')[0];
    setCutOffDate(dateStr);
    setIsEnabled(true);
  };

  const handleSave = async () => {
    if (!canManage) {
      setErrorMsg('Anda tidak memiliki izin Administrator/Pemilik untuk mengubah tanggal cut-off database ini.');
      return;
    }

    if (isEnabled && !cutOffDate) {
      setErrorMsg('Silakan tentukan Tanggal Cut-Off Data sebelum mengaktifkan proteksi.');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);

    try {
      const email = currentUserEmail || getCurrentUserEmail();
      const name = currentUserName || getCurrentUserName() || email;

      const updated = updateDatabaseCutOff(databaseMeta.id, {
        cutOffEnabled: isEnabled,
        cutOffDate: isEnabled ? cutOffDate : undefined,
        cutOffNote: cutOffNote,
        userEmail: email || undefined,
        userName: name || undefined,
      });

      if (updated) {
        // Sync to cloud Firestore
        await syncDatabaseMetaToCloud(updated);
        onCutOffUpdated(updated);

        setSuccessMsg(
          isEnabled
            ? `Berhasil mengaktifkan Tanggal Cut-Off Data per ${new Date(cutOffDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}. Transaksi lampau kini terkunci.`
            : 'Proteksi Tanggal Cut-Off berhasil dinonaktifkan. Semua periode transaksi kini terbuka kembali.'
        );

        setTimeout(() => {
          setSuccessMsg(null);
          onClose();
        }, 1800);
      }
    } catch (err: any) {
      console.error('Failed to update cut-off settings:', err);
      setErrorMsg(err?.message || 'Gagal menyimpan pengaturan cut-off data.');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDisplayDate = (d?: string | null) => {
    if (!d) return '-';
    try {
      const dateObj = new Date(d);
      return dateObj.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return d;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-white flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-800 via-red-700 to-rose-900 px-6 py-4 flex items-center justify-between border-b border-red-600/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-950/60 border border-red-400/30 rounded-xl text-amber-300 shadow-inner">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Pengaturan Tanggal Cut-Off Data
                </h2>
                {isEnabled ? (
                  <span className="px-2 py-0.5 text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    KUNCI AKTIF
                  </span>
                ) : (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700 rounded-full">
                    NONAKTIF
                  </span>
                )}
              </div>
              <p className="text-xs text-red-100">
                Kunci periode transaksi lampau untuk integritas pembukuan & audit
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-red-200 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Target Database Context */}
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <span className="text-slate-400 font-medium">Database Aktif:</span>
              <span className="font-bold text-white bg-slate-900 px-2.5 py-1 rounded border border-slate-700">
                {databaseMeta.name}
              </span>
            </div>
            <span className="text-slate-400">
              {databaseMeta.companyName || 'Perusahaan'}
            </span>
          </div>

          {/* Success / Error Messages */}
          {successMsg && (
            <div className="p-3.5 bg-emerald-950/60 border border-emerald-500/50 rounded-xl text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 bg-rose-950/60 border border-rose-500/50 rounded-xl text-rose-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Explanation Alert */}
          <div className="bg-blue-950/40 border border-blue-800/50 rounded-xl p-4 text-xs text-blue-200 leading-relaxed flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-100 mb-1">
                Fungsi Tanggal Cut-Off (Tutup Buku):
              </p>
              <p>
                Ketika proteksi diaktifkan, seluruh transaksi pembukuan dengan tanggal{' '}
                <strong className="text-amber-300">pada atau sebelum (≤) Tanggal Cut-Off</strong>{' '}
                akan <strong className="text-white">DIKUNCI (LOCKED)</strong> secara otomatis.
                Pengguna tidak dapat menambah transaksi baru, mengubah (*edit*), maupun menghapus
                transaksi yang berada di dalam periode terkunci tersebut untuk mencegah distorsi laporan keuangan resmi.
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <label className="text-sm font-bold text-white flex items-center gap-2 cursor-pointer">
                {isEnabled ? (
                  <Lock className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Unlock className="w-4 h-4 text-slate-400" />
                )}
                <span>Aktifkan Proteksi Cut-Off Data</span>
              </label>
              <p className="text-xs text-slate-400 mt-0.5">
                Kunci transaksi pada atau sebelum tanggal yang ditentukan di bawah ini
              </p>
            </div>
            <button
              type="button"
              disabled={!canManage}
              onClick={() => setIsEnabled(!isEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 ${
                isEnabled ? 'bg-emerald-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  isEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Cut-Off Date Picker & Quick Presets */}
          <div className={`space-y-4 transition-all duration-200 ${isEnabled ? 'opacity-100' : 'opacity-60'}`}>
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-amber-400" />
                  <span>Tanggal Batas Cut-Off Data (Terkunci s/d Tanggal Ini):</span>
                </label>
                <span className="text-[11px] text-slate-400 font-mono">
                  {cutOffDate ? formatDisplayDate(cutOffDate) : 'Belum ditentukan'}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <input
                  type="date"
                  value={cutOffDate}
                  disabled={!isEnabled || !canManage}
                  onChange={(e) => setCutOffDate(e.target.value)}
                  className="bg-slate-900 border border-slate-600 focus:border-amber-400 text-white rounded-lg px-3 py-2 text-sm font-mono font-bold focus:outline-none flex-1 disabled:opacity-50 cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                />
              </div>

              {/* Quick Presets */}
              <div className="pt-2 border-t border-slate-700/60">
                <span className="text-[11px] text-slate-400 block mb-2 font-medium">
                  Pintasan Tanggal Cepat:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={() => applyPreset('LAST_MONTH_END')}
                    className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-700 border border-slate-700 hover:border-slate-500 rounded-md text-slate-300 hover:text-white transition-all cursor-pointer"
                  >
                    Akhir Bulan Lalu
                  </button>
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={() => applyPreset('LAST_QUARTER_END')}
                    className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-700 border border-slate-700 hover:border-slate-500 rounded-md text-slate-300 hover:text-white transition-all cursor-pointer"
                  >
                    Akhir Kuartal Lalu
                  </button>
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={() => applyPreset('LAST_YEAR_END')}
                    className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-700 border border-slate-700 hover:border-slate-500 rounded-md text-slate-300 hover:text-white transition-all cursor-pointer"
                  >
                    Akhir Tahun Lalu (31 Des)
                  </button>
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={() => applyPreset('TODAY')}
                    className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-700 border border-slate-700 hover:border-slate-500 rounded-md text-slate-300 hover:text-white transition-all cursor-pointer"
                  >
                    Hari Ini
                  </button>
                </div>
              </div>
            </div>

            {/* Cut-Off Note / Reason */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-4 space-y-2">
              <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                <span>Catatan / Alasan Cut-Off (Opsional):</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  Terlihat oleh tim & auditor
                </span>
              </label>
              <textarea
                value={cutOffNote}
                disabled={!isEnabled || !canManage}
                onChange={(e) => setCutOffNote(e.target.value)}
                placeholder="Contoh: Tutup Buku Semester I 2026 telah diaudit KAP & disetujui Rapat Pengurus."
                rows={2}
                className="w-full bg-slate-900 border border-slate-600 focus:border-amber-400 text-white rounded-lg p-2.5 text-xs focus:outline-none resize-none disabled:opacity-50"
              />
            </div>
          </div>

          {/* Realtime Impact Summary & Statistics */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <History className="w-4 h-4 text-emerald-400" />
                <span>Ringkasan Dampak Penguncian Transaksi:</span>
              </span>
              <span className="text-[11px] text-slate-400">
                Total {stats.totalTransactions} Transaksi
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Transaksi Terkunci (≤ Cut-Off)
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-lg font-black text-rose-400">
                    {stats.lockedCount}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">transaksi</span>
                </div>
                <span className="text-[10px] text-rose-300/80 block mt-0.5">
                  {stats.isLocked ? 'Tidak dapat diubah/dihapus' : 'Sedang terbuka'}
                </span>
              </div>

              <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Transaksi Terbuka (&gt; Cut-Off)
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-lg font-black text-emerald-400">
                    {stats.unlockedCount}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">transaksi</span>
                </div>
                <span className="text-[10px] text-emerald-300/80 block mt-0.5">
                  Dapat diedit &amp; ditambah
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1 bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Rentang Terkunci
                </span>
                <span className="text-xs font-semibold text-slate-200 block mt-1">
                  {stats.earliestLockedDate
                    ? `${formatDisplayDate(stats.earliestLockedDate)} s/d ${formatDisplayDate(stats.cutOffDate)}`
                    : '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Last Update Metadata */}
          {databaseMeta.cutOffUpdatedAt && (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 text-[11px] text-slate-400 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>Terakhir diperbarui oleh:</span>
                <strong className="text-slate-200">{databaseMeta.cutOffUpdatedBy || 'Pengguna'}</strong>
              </div>
              <span>
                {new Date(databaseMeta.cutOffUpdatedAt).toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          )}

          {/* Shortcut to Reports per Cut-Off Date */}
          {isEnabled && cutOffDate && onOpenReportAtCutOff && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  onOpenReportAtCutOff(cutOffDate);
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-900/40 hover:bg-blue-800/60 border border-blue-600/50 hover:border-blue-400 rounded-xl text-xs font-bold text-blue-200 hover:text-white transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                <span>Buka Laporan Keuangan Posisi Cut-off ({formatDisplayDate(cutOffDate)})</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-950 px-6 py-4 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={isSaving || !canManage}
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-red-700 to-rose-700 hover:from-red-600 hover:to-rose-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-950/40 active:scale-95 disabled:opacity-50 transition-all cursor-pointer border border-red-500/30"
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
            )}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan Cut-Off'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
