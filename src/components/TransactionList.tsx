import React, { useState } from 'react';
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
} from 'lucide-react';
import { Account, Transaction, TransactionType } from '../types';
import { formatRupiah, getPostedJournal } from '../utils/accounting';

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  filterType?: TransactionType | 'ALL';
  onOpenAddModal: (type: TransactionType) => void;
  onEditTransaction: (trx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onViewJournal: (trx: Transaction) => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  accounts,
  filterType = 'ALL',
  onOpenAddModal,
  onEditTransaction,
  onDeleteTransaction,
  onViewJournal,
}) => {
  const [selectedType, setSelectedType] = useState<TransactionType | 'ALL'>(filterType);
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Delete modal
  const [deleteCandidate, setDeleteCandidate] = useState<Transaction | null>(null);

  // Filter logic
  const filteredTransactions = transactions
    .filter((trx) => {
      if (selectedType !== 'ALL' && trx.type !== selectedType) return false;
      if (startDate && trx.date < startDate) return false;
      if (endDate && trx.date > endDate) return false;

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

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-gradient-to-r from-red-700 via-blue-900 to-red-800 border border-blue-900 rounded-2xl p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ReceiptText className="w-6 h-6 text-white" />
            Riwayat & Postingan Transaksi
          </h2>
          <p className="text-xs text-blue-100 mt-1">
            Daftar lengkap hasil posting transaksi kas, bank, transfer, dan jurnal umum
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenAddModal('KAS_MASUK')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer border border-red-400/30"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Transaksi</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 text-slate-800 space-y-3 shadow-sm">
        <div className="flex overflow-x-auto gap-1.5 pb-2 scrollbar-none">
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
                <th className="py-3 px-4 text-center">Hasil Jurnal</th>
                <th className="py-3 px-4 text-center">Aksi Edit / Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Tidak ditemukan transaksi yang sesuai kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((trx) => {
                  const amount = getTransactionAmount(trx);
                  return (
                    <tr key={trx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{trx.date}</div>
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

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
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
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-md w-full text-white shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2 bg-rose-500/10 rounded-lg">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Konfirmasi Hapus Transaksi</h3>
            </div>

            <p className="text-xs text-slate-300">
              Apakah Anda yakin ingin menghapus transaksi{' '}
              <span className="font-bold text-white font-mono">{deleteCandidate.transactionNo}</span> ({deleteCandidate.description})?
            </p>
            <p className="text-[11px] text-slate-400">
              Penghapusan transaksi ini akan membatalkan posting jurnal terkait secara otomatis.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteCandidate(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  onDeleteTransaction(deleteCandidate.id);
                  setDeleteCandidate(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
              >
                Ya, Hapus Transaksi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
