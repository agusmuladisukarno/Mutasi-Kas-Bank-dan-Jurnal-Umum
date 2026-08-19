import React, { useState, useEffect } from 'react';
import {
  ReceiptText,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  Plus,
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  BookOpen,
  AlertCircle,
  Calendar,
  MessageSquare,
  Lock,
  Unlock,
  ShieldCheck,
} from 'lucide-react';
import { Account, Transaction, TransactionType, DatabaseMeta } from '../types';
import { formatRupiah, getPostedJournal } from '../utils/accounting';
import {
  loadTransactionComments,
  getActiveDatabaseId,
  canUserEditDatabaseContent,
  isTransactionLockedByCutOff,
} from '../utils/storage';
import { TransactionCommentsModal } from './TransactionCommentsModal';

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  filterType?: TransactionType | 'ALL';
  onOpenAddModal: (type: TransactionType) => void;
  onEditTransaction: (trx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onViewJournal: (trx: Transaction) => void;
  currentUserEmail?: string | null;
  currentUserName?: string | null;
  databaseId?: string;
  databaseMeta?: DatabaseMeta | null;
  onToggleDisableComments?: (trxId: string, disabled: boolean) => void;
  onOpenCutOffModal?: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  accounts,
  filterType = 'ALL',
  onOpenAddModal,
  onEditTransaction,
  onDeleteTransaction,
  onViewJournal,
  currentUserEmail,
  currentUserName,
  databaseId,
  databaseMeta,
  onToggleDisableComments,
  onOpenCutOffModal,
}) => {
  const targetDbId = databaseId || getActiveDatabaseId();
  const canEdit = canUserEditDatabaseContent(databaseMeta, currentUserEmail);
  const [selectedType, setSelectedType] = useState<TransactionType | 'ALL'>(filterType);
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [lockFilter, setLockFilter] = useState<'ALL' | 'LOCKED' | 'UNLOCKED'>('ALL');

  // Comment modal state
  const [activeCommentTrx, setActiveCommentTrx] = useState<Transaction | null>(null);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});

  const isCutOffActive = Boolean(databaseMeta?.cutOffEnabled && databaseMeta?.cutOffDate);
  const cutOffDateStr = databaseMeta?.cutOffDate ? databaseMeta.cutOffDate.slice(0, 10) : '';

  const refreshCommentCounts = () => {
    const allComments = loadTransactionComments(targetDbId);
    const counts: Record<string, number> = {};
    (allComments || []).forEach((c) => {
      if (c && c.transactionId) {
        counts[c.transactionId] = (counts[c.transactionId] || 0) + 1;
      }
    });
    setCommentCounts(counts);
  };

  useEffect(() => {
    refreshCommentCounts();
  }, [targetDbId, transactions]);

  // Keep internal filter in sync when parent tab changes
  React.useEffect(() => {
    setSelectedType(filterType);
  }, [filterType]);

  // Delete modal
  const [deleteCandidate, setDeleteCandidate] = useState<Transaction | null>(null);

  // Active targeted transaction type for the add action
  const activeAddType: TransactionType =
    selectedType === 'ALL' ? (filterType === 'ALL' ? 'KAS_MASUK' : (filterType as TransactionType)) : selectedType;

  // Filter logic
  const filteredTransactions = transactions
    .filter((trx) => {
      if (selectedType !== 'ALL' && trx.type !== selectedType) return false;
      if (startDate && trx.date < startDate) return false;
      if (endDate && trx.date > endDate) return false;

      // Lock filter (Cut-off status)
      if (isCutOffActive && lockFilter !== 'ALL') {
        const isLocked = isTransactionLockedByCutOff(trx.date, databaseMeta);
        if (lockFilter === 'LOCKED' && !isLocked) return false;
        if (lockFilter === 'UNLOCKED' && isLocked) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = trx.transactionNo.toLowerCase().includes(q);
        const matchDesc = trx.description.toLowerCase().includes(q);
        const matchContact = trx.contact?.toLowerCase().includes(q);
        return matchNo || matchDesc || matchContact;
      }

      return true;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.transactionNo.localeCompare(a.transactionNo));

  const typeLabels: { id: TransactionType | 'ALL'; label: string }[] = [
    { id: 'ALL', label: 'Semua Transaksi' },
    { id: 'KAS_MASUK', label: 'Kas Masuk' },
    { id: 'KAS_KELUAR', label: 'Kas Keluar' },
    { id: 'TRANSFER', label: 'Transfer' },
    { id: 'JURNAL_UMUM', label: 'Jurnal Umum' },
  ];

  const getTransactionAmount = (trx: Transaction) => {
    if (trx.type === 'KAS_MASUK' || trx.type === 'KAS_KELUAR') {
      return trx.allocations?.reduce((sum, a) => sum + (Number(a.amount) || 0), 0) || 0;
    }
    if (trx.type === 'TRANSFER') {
      return trx.transferAmount || 0;
    }
    if (trx.type === 'JURNAL_UMUM') {
      return trx.journalLines?.reduce((sum, l) => sum + (Number(l.debit) || 0), 0) || 0;
    }
    return 0;
  };

  // Dynamic Header Title & Button
  const getHeaderMeta = () => {
    const effectiveType = selectedType;
    switch (effectiveType) {
      case 'KAS_MASUK':
        return {
          title: 'Riwayat Transaksi Kas Masuk',
          subtitle: 'Daftar penerimaan kas dan bank beserta postingan jurnal otomatis',
          buttonText: 'Tambah Kas Masuk',
          icon: PlusCircle,
          btnBg: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400/40',
        };
      case 'KAS_KELUAR':
        return {
          title: 'Riwayat Transaksi Kas Keluar',
          subtitle: 'Daftar pengeluaran kas dan bank beserta postingan jurnal otomatis',
          buttonText: 'Tambah Kas Keluar',
          icon: MinusCircle,
          btnBg: 'bg-rose-600 hover:bg-rose-500 border-rose-400/40',
        };
      case 'TRANSFER':
        return {
          title: 'Riwayat Transaksi Transfer Antar Kas/Bank',
          subtitle: 'Daftar mutasi pemindahan dana antar rekening kas dan bank',
          buttonText: 'Tambah Transfer',
          icon: ArrowLeftRight,
          btnBg: 'bg-indigo-600 hover:bg-indigo-500 border-indigo-400/40',
        };
      case 'JURNAL_UMUM':
        return {
          title: 'Riwayat Transaksi Jurnal Umum',
          subtitle: 'Daftar entri jurnal penyesuaian & transaksi umum multi-baris (Debit & Kredit)',
          buttonText: 'Buat Jurnal Umum',
          icon: BookOpen,
          btnBg: 'bg-amber-600 hover:bg-amber-500 border-amber-400/40',
        };
      default:
        return {
          title: 'Riwayat & Postingan Semua Transaksi',
          subtitle: 'Daftar lengkap hasil posting seluruh transaksi kas, bank, transfer, dan jurnal umum',
          buttonText: 'Tambah Transaksi',
          icon: Plus,
          btnBg: 'bg-red-600 hover:bg-red-500 border-red-400/40',
        };
    }
  };

  const headerMeta = getHeaderMeta();
  const HeaderIcon = headerMeta.icon;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-gradient-to-r from-red-700 via-blue-900 to-red-800 border border-blue-900 rounded-2xl p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <HeaderIcon className="w-6 h-6 text-white shrink-0" />
            <span>{headerMeta.title}</span>
          </h2>
          <p className="text-xs text-blue-100 mt-1">
            {headerMeta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filterType !== 'ALL' && canEdit && (
            <button
              onClick={() => onOpenAddModal(activeAddType)}
              className={`flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer border ${headerMeta.btnBg}`}
            >
              <HeaderIcon className="w-4 h-4" />
              <span>+ {headerMeta.buttonText}</span>
            </button>
          )}
          {!canEdit && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/60 border border-slate-700/60 rounded-xl text-slate-300 text-xs font-medium">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>Mode Penglihat (Read-Only)</span>
            </div>
          )}
        </div>
      </div>

      {/* Cut-Off Status Banner */}
      {isCutOffActive && (
        <div className="bg-gradient-to-r from-amber-950/80 via-amber-900/60 to-slate-900 border border-amber-500/50 rounded-2xl p-4 text-amber-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-400 shrink-0 mt-0.5">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-amber-200">
                  Proteksi Tanggal Cut-Off Data Aktif
                </h3>
                <span className="px-2 py-0.5 bg-amber-500/30 text-amber-300 font-mono font-bold text-[11px] rounded-full border border-amber-400/40">
                  s/d {cutOffDateStr ? new Date(cutOffDateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : cutOffDateStr}
                </span>
              </div>
              <p className="text-xs text-amber-200/80 mt-0.5">
                {databaseMeta?.cutOffNote ? (
                  <span><strong className="text-amber-100">Catatan:</strong> {databaseMeta.cutOffNote}</span>
                ) : (
                  'Seluruh transaksi pada atau sebelum tanggal cut-off terkunci demi menjaga integritas pembukuan.'
                )}
              </p>
            </div>
          </div>

          {onOpenCutOffModal && canEdit && (
            <button
              onClick={onOpenCutOffModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Kelola Cut-Off</span>
            </button>
          )}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 text-slate-800 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Only display sub-pills if viewing 'ALL' (Semua Transaksi) */}
          {filterType === 'ALL' && (
            <div className="flex overflow-x-auto gap-1.5 pb-1 scrollbar-none">
              {typeLabels.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedType(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedType === item.id
                      ? 'bg-blue-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {/* Quick Lock Filter when Cut-Off is Active */}
          {isCutOffActive && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setLockFilter('ALL')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all text-xs cursor-pointer ${
                  lockFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({transactions.length})
              </button>
              <button
                type="button"
                onClick={() => setLockFilter('LOCKED')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all text-xs cursor-pointer ${
                  lockFilter === 'LOCKED'
                    ? 'bg-amber-100 text-amber-900 shadow-xs border border-amber-300'
                    : 'text-amber-800 hover:text-amber-950'
                }`}
              >
                <Lock className="w-3 h-3 text-amber-700" />
                <span>Terkunci</span>
              </button>
              <button
                type="button"
                onClick={() => setLockFilter('UNLOCKED')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all text-xs cursor-pointer ${
                  lockFilter === 'UNLOCKED'
                    ? 'bg-emerald-100 text-emerald-900 shadow-xs border border-emerald-300'
                    : 'text-emerald-800 hover:text-emerald-950'
                }`}
              >
                <Unlock className="w-3 h-3 text-emerald-700" />
                <span>Terbuka</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari no. bukti, deskripsi, kontak..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              placeholder="Dari Tanggal"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              placeholder="Sampai Tanggal"
            />
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-xs text-red-600 hover:text-red-800 font-bold underline shrink-0 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-bold">
                <th className="py-3 px-4">Tanggal / No. Bukti</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Keterangan & Kontak</th>
                <th className="py-3 px-4 text-right">Nominal (Rp)</th>
                <th className="py-3 px-4 text-center">Jurnal</th>
                <th className="py-3 px-4 text-center">Catatan / Komentar</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Tidak ditemukan transaksi yang sesuai kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((trx) => {
                  const amount = getTransactionAmount(trx);
                  const count = commentCounts[trx.id] || 0;
                  const isTrxLocked = isTransactionLockedByCutOff(trx.date, databaseMeta);
                  return (
                    <tr
                      key={trx.id}
                      className={`hover:bg-slate-50 transition-colors ${
                        isTrxLocked ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <span>{trx.date}</span>
                          {isTrxLocked && (
                            <span
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded shadow-xs"
                              title={`Terkunci oleh Tanggal Cut-Off Data (≤ ${cutOffDateStr})`}
                            >
                              <Lock className="w-2.5 h-2.5 text-amber-700" />
                              <span>Cut-off</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-blue-700 font-bold">
                          {trx.transactionNo}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {trx.type === 'KAS_MASUK' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 rounded">
                            <PlusCircle className="w-3 h-3 text-blue-600" /> Kas Masuk
                          </span>
                        )}
                        {trx.type === 'KAS_KELUAR' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-red-50 text-red-600 border border-red-200 rounded">
                            <MinusCircle className="w-3 h-3 text-red-600" /> Kas Keluar
                          </span>
                        )}
                        {trx.type === 'TRANSFER' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-blue-900 text-white rounded">
                            <ArrowLeftRight className="w-3 h-3 text-blue-200" /> Transfer
                          </span>
                        )}
                        {trx.type === 'JURNAL_UMUM' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded">
                            <BookOpen className="w-3 h-3 text-amber-600" /> Jurnal Umum
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900">{trx.description}</div>
                        {trx.contact && (
                          <div className="text-[10px] text-slate-500">Kontak: {trx.contact}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        {formatRupiah(amount)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => onViewJournal(trx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-semibold rounded border border-blue-200 transition-colors cursor-pointer"
                          title="Lihat Jurnal per Transaksi"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-700" />
                          <span>Jurnal</span>
                        </button>
                      </td>

                      {/* Transaction Comments Button with Count Badge and Lock Indicator */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => setActiveCommentTrx(trx)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors cursor-pointer ${
                            trx.commentsDisabled
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                              : count > 0
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300 shadow-xs'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                          title={
                            trx.commentsDisabled
                              ? 'Komentar Dinonaktifkan oleh Admin (Klik untuk melihat riwayat atau mengaktifkan kembali)'
                              : 'Tulis atau Lihat Catatan/Komentar (Maks. 140 Karakter)'
                          }
                        >
                          {trx.commentsDisabled ? (
                            <Lock className="w-3.5 h-3.5 text-amber-600" />
                          ) : (
                            <MessageSquare className={`w-3.5 h-3.5 ${count > 0 ? 'text-emerald-600' : 'text-slate-500'}`} />
                          )}
                          <span>Komentar</span>
                          {trx.commentsDisabled && (
                            <span className="px-1 py-0.2 bg-amber-200 text-amber-900 rounded text-[9px] font-bold">
                              Kunci
                            </span>
                          )}
                          {count > 0 && (
                            <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded-full text-[10px] font-bold">
                              {count}
                            </span>
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {canEdit ? (
                          <div className="flex items-center justify-center gap-1.5">
                            {isTrxLocked ? (
                              <div
                                className="flex items-center gap-1 px-2 py-1 bg-slate-100 border border-slate-300 text-slate-400 rounded text-[10px] cursor-not-allowed"
                                title={`Terkunci oleh Tanggal Cut-Off Data (≤ ${cutOffDateStr}). Transaksi tidak dapat diubah atau dihapus.`}
                              >
                                <Lock className="w-3 h-3 text-amber-600" />
                                <span className="font-semibold text-slate-500">Terkunci</span>
                              </div>
                            ) : (
                              <>
                                <button
                                  onClick={() => onEditTransaction(trx)}
                                  className="p-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded transition-colors"
                                  title="Edit Transaksi"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setDeleteCandidate(trx)}
                                  className="p-1.5 bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 hover:text-white rounded transition-colors border border-rose-800/40"
                                  title="Hapus Transaksi"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Hanya Lihat</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Comments Modal */}
      {activeCommentTrx && (
        <TransactionCommentsModal
          transaction={activeCommentTrx}
          accounts={accounts}
          onClose={() => setActiveCommentTrx(null)}
          currentUserEmail={currentUserEmail}
          currentUserName={currentUserName}
          databaseId={targetDbId}
          databaseMeta={databaseMeta}
          onToggleDisableComments={(trxId, disabled) => {
            if (onToggleDisableComments) {
              onToggleDisableComments(trxId, disabled);
            }
            setActiveCommentTrx((prev) =>
              prev && prev.id === trxId
                ? {
                    ...prev,
                    commentsDisabled: disabled,
                    commentsDisabledBy: disabled ? (currentUserEmail || 'Administrator') : undefined,
                    commentsDisabledAt: disabled ? new Date().toISOString() : undefined,
                  }
                : prev
            );
          }}
          onCommentsUpdated={refreshCommentCounts}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteCandidate && (() => {
        const isDeleteCandidateLocked = isTransactionLockedByCutOff(deleteCandidate.date, databaseMeta);
        return (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-md w-full text-white shadow-2xl p-5 space-y-4">
              <div className="flex items-center gap-3 text-rose-400">
                <div className="p-2 bg-rose-500/10 rounded-lg">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white">Konfirmasi Hapus Transaksi</h3>
              </div>

              {isDeleteCandidateLocked ? (
                <div className="p-3 bg-amber-950/80 border border-amber-500/60 rounded-lg text-amber-200 text-xs flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-amber-300 font-bold block mb-0.5">
                      Transaksi Terkunci oleh Tanggal Cut-Off
                    </strong>
                    <p className="text-[11px] text-amber-200/90 leading-relaxed">
                      Transaksi ini bertanggal <strong>{deleteCandidate.date}</strong> (≤ {cutOffDateStr}) dan tidak dapat dihapus selama fitur Cut-Off aktif.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-300">
                    Apakah Anda yakin ingin menghapus transaksi{' '}
                    <span className="font-bold text-white font-mono">{deleteCandidate.transactionNo}</span> ({deleteCandidate.description})?
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Penghapusan transaksi ini akan membatalkan posting jurnal terkait secara otomatis.
                  </p>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setDeleteCandidate(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors"
                >
                  {isDeleteCandidateLocked ? 'Tutup' : 'Batal'}
                </button>
                {!isDeleteCandidateLocked && (
                  <button
                    onClick={() => {
                      onDeleteTransaction(deleteCandidate.id);
                      setDeleteCandidate(null);
                    }}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
                  >
                    Ya, Hapus Transaksi
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
