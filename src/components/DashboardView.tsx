import React from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  CircleDollarSign,
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  BookOpen,
  Eye,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Database,
  Building2,
  Settings,
  BrickWall,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { Account, Transaction, TransactionType, DatabaseMeta } from '../types';
import {
  formatRupiah,
  calculateAccountBalances,
  calculateIncomeStatement,
  getPostedJournal,
} from '../utils/accounting';
import {
  getCurrentUserEmail,
  canUserEditDatabaseContent,
  isTransactionLockedByCutOff,
} from '../utils/storage';
import { Lock } from 'lucide-react';

interface DashboardViewProps {
  accounts: Account[];
  transactions: Transaction[];
  activeDatabase?: DatabaseMeta;
  allDatabases?: DatabaseMeta[];
  onOpenDatabaseManager: () => void;
  onSelectDatabase?: (db: DatabaseMeta) => void;
  onOpenForm: (type: TransactionType) => void;
  onNavigateTab: (tab: any, subTab?: any) => void;
  onViewJournal: (transaction: Transaction) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts = [],
  transactions = [],
  activeDatabase,
  allDatabases = [],
  onOpenDatabaseManager,
  onSelectDatabase,
  onOpenForm,
  onNavigateTab,
  onViewJournal,
}) => {
  const balanceMap = calculateAccountBalances(accounts, transactions);

  // Filter Cash & Bank accounts
  const cashBankAccounts = (accounts || []).filter((acc) => acc.isCashBank);
  let totalCashBankBalance = 0;

  (cashBankAccounts || []).forEach((acc) => {
    const bal = balanceMap.get(acc.id);
    if (bal) {
      totalCashBankBalance += bal.endingBalance;
    }
  });

  // Calculate Income & Expenses
  const incomeStmt = calculateIncomeStatement(accounts, transactions);

  // Recent transactions sorted by date
  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Banner: Laman Dinding Informasi */}
      <div className="bg-gradient-to-r from-red-700 via-blue-900 to-red-800 border border-blue-900 rounded-2xl p-5 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-white/20 text-white border border-white/30 rounded-xl shrink-0 shadow-inner backdrop-blur-sm">
            <BrickWall className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">
              <span>Laman Dinding Informasi</span>
            </h2>
          </div>
        </div>

        {/* Database Switcher */}
        {allDatabases.length > 1 && (
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
            <div className="relative">
              <select
                value={activeDatabase?.id || ''}
                onChange={(e) => {
                  const selected = allDatabases.find((d) => d.id === e.target.value);
                  if (selected && onSelectDatabase) {
                    onSelectDatabase(selected);
                  }
                }}
                className="bg-blue-950 text-white border border-blue-400/60 hover:border-white rounded-xl px-3 py-2 text-xs font-bold focus:outline-none cursor-pointer pr-8 appearance-none"
              >
                {allDatabases.map((db) => (
                  <option key={db.id} value={db.id}>
                    Pindah: {db.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-blue-200 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Total Kas & Bank */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm hover:shadow-md hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Kas & Bank
            </span>
            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-lg border border-blue-100">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-blue-900 tracking-tight">
              {formatRupiah(totalCashBankBalance)}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {cashBankAccounts.length} Rekening Kas/Bank Terhubung
            </p>
          </div>
        </div>

        {/* Total Pendapatan */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm hover:shadow-md hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Pendapatan
            </span>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-blue-700 tracking-tight">
              {formatRupiah(incomeStmt.totalRevenue)}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Akumulasi Akun Pendapatan
            </p>
          </div>
        </div>

        {/* Total Beban */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm hover:shadow-md hover:border-red-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Beban / Biaya
            </span>
            <div className="p-2.5 bg-red-50 text-red-600 rounded-lg border border-red-100">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-red-600 tracking-tight">
              {formatRupiah(incomeStmt.totalExpense)}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Akumulasi Akun Beban
            </p>
          </div>
        </div>

        {/* Laba / Rugi Bersih */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Laba / Rugi Bersih
            </span>
            <div
              className={`p-2.5 rounded-lg border ${
                incomeStmt.netProfit >= 0
                  ? 'bg-blue-50 text-blue-700 border-blue-100'
                  : 'bg-red-50 text-red-600 border-red-100'
              }`}
            >
              <CircleDollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3
              className={`text-2xl font-extrabold tracking-tight ${
                incomeStmt.netProfit >= 0 ? 'text-blue-800' : 'text-red-600'
              }`}
            >
              {formatRupiah(incomeStmt.netProfit)}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {incomeStmt.netProfit >= 0 ? 'Surplus Laba' : 'Defisit Rugi'} (Pendapatan - Beban)
            </p>
          </div>
        </div>
      </div>

      {/* Cash/Bank Account Cards */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-blue-700" />
              Rincian Saldo Kas & Bank
            </h3>
            <p className="text-xs text-slate-500">
              Posisi dana terkini di tiap rekening kas dan bank
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('coa')}
            className="text-xs text-blue-700 hover:text-blue-900 font-semibold flex items-center gap-1 cursor-pointer"
          >
            Atur Akun →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {cashBankAccounts.map((acc) => {
            const bal = balanceMap.get(acc.id);
            const amount = bal ? bal.endingBalance : 0;
            return (
              <div
                key={acc.id}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-blue-900 text-white rounded">
                    {acc.code}
                  </span>
                  <span className="text-xs font-medium text-slate-600">{acc.name}</span>
                </div>
                <div className="mt-3">
                  <span className="text-lg font-bold text-slate-900">{formatRupiah(amount)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content Grid: Recent Transactions & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity Table (2 cols) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-red-600" />
                Transaksi Terkini
              </h3>
              <p className="text-xs text-slate-500">
                Postingan transaksi terbaru beserta jurnal otomatis
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('transactions')}
              className="text-xs text-red-600 hover:text-red-800 font-semibold cursor-pointer"
            >
              Lihat Semua ({transactions.length}) →
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-sm">
              Belum ada transaksi tercatat. Silakan tambah transaksi baru.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-bold">
                    <th className="py-2.5 px-3">Tanggal / No</th>
                    <th className="py-2.5 px-3">Jenis</th>
                    <th className="py-2.5 px-3">Deskripsi</th>
                    <th className="py-2.5 px-3 text-right">Nominal</th>
                    <th className="py-2.5 px-3 text-center">Jurnal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {recentTransactions.map((trx) => {
                    const journal = getPostedJournal(trx);
                    let displayAmount = 0;
                    if (trx.type === 'KAS_MASUK' || trx.type === 'KAS_KELUAR') {
                      displayAmount =
                        trx.allocations?.reduce((sum, a) => sum + a.amount, 0) || 0;
                    } else if (trx.type === 'TRANSFER') {
                      displayAmount = trx.transferAmount || 0;
                    } else if (trx.type === 'JURNAL_UMUM') {
                      displayAmount =
                        trx.journalLines?.reduce((sum, l) => sum + l.debit, 0) || 0;
                    }

                    const isTrxLocked = isTransactionLockedByCutOff(trx.date, activeDatabase);
                    return (
                      <tr
                        key={trx.id}
                        className={`hover:bg-slate-50 transition-colors ${
                          isTrxLocked ? 'bg-amber-50/20' : ''
                        }`}
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                            <span>{trx.date}</span>
                            {isTrxLocked && (
                              <span
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded shadow-xs"
                                title={`Terkunci oleh Tanggal Cut-Off (≤ ${activeDatabase?.cutOffDate})`}
                              >
                                <Lock className="w-2.5 h-2.5 text-amber-700" />
                                <span>Cut-off</span>
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {trx.transactionNo}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          {trx.type === 'KAS_MASUK' && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 rounded">
                              Kas Masuk
                            </span>
                          )}
                          {trx.type === 'KAS_KELUAR' && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-red-50 text-red-600 border border-red-200 rounded">
                              Kas Keluar
                            </span>
                          )}
                          {trx.type === 'TRANSFER' && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-900 text-white rounded">
                              Transfer
                            </span>
                          )}
                          {trx.type === 'JURNAL_UMUM' && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded">
                              Jurnal Umum
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 max-w-[200px] truncate">
                          <div className="text-slate-900 font-medium truncate">{trx.description}</div>
                          {trx.contact && (
                            <div className="text-[10px] text-slate-500 truncate">
                              Kontak: {trx.contact}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">
                          {formatRupiah(displayAmount)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => onViewJournal(trx)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md transition-colors border border-blue-200 cursor-pointer"
                            title="Lihat Jurnal per Transaksi"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Action Shortcuts & Laporan Links (1 col) */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm">
            <h3 className="text-xs font-bold text-slate-500 mb-3 uppercase tracking-wider flex items-center justify-between">
              <span>Input Transaksi Cepat</span>
              {!canUserEditDatabaseContent(activeDatabase, getCurrentUserEmail()) && (
                <span className="text-[10px] text-slate-400 font-normal lowercase">mode hanya-lihat</span>
              )}
            </h3>
            {canUserEditDatabaseContent(activeDatabase, getCurrentUserEmail()) ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onOpenForm('KAS_MASUK')}
                  className="flex flex-col items-center justify-center p-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-all text-blue-800 group cursor-pointer"
                >
                  <PlusCircle className="w-6 h-6 mb-1 text-blue-600 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold">Kas Masuk</span>
                </button>

                <button
                  onClick={() => onOpenForm('KAS_KELUAR')}
                  className="flex flex-col items-center justify-center p-3 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-all text-red-800 group cursor-pointer"
                >
                  <MinusCircle className="w-6 h-6 mb-1 text-red-600 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold">Kas Keluar</span>
                </button>

                <button
                  onClick={() => onOpenForm('TRANSFER')}
                  className="flex flex-col items-center justify-center p-3 bg-blue-900 hover:bg-blue-950 text-white rounded-xl transition-all group cursor-pointer"
                >
                  <ArrowLeftRight className="w-6 h-6 mb-1 text-blue-200 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold">Transfer</span>
                </button>

                <button
                  onClick={() => onOpenForm('JURNAL_UMUM')}
                  className="flex flex-col items-center justify-center p-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-all text-amber-800 group cursor-pointer"
                >
                  <BookOpen className="w-6 h-6 mb-1 text-amber-600 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold">Jurnal Umum</span>
                </button>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
                <p className="text-xs text-slate-600 font-medium">
                  Akses Anda adalah <span className="font-bold text-emerald-600">Penglihat (Viewer)</span>.
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Anda dapat meninjau saldo, riwayat pembukuan, serta memberi komentar/catatan evaluasi pada transaksi dan laporan keuangan.
                </p>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 shadow-sm">
            <h3 className="text-xs font-bold text-slate-500 mb-3 uppercase tracking-wider">
              Laporan Keuangan
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => onNavigateTab('reports', 'buku-besar')}
                className="w-full flex items-center justify-between p-2.5 bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-lg text-xs text-slate-800 transition-colors cursor-pointer"
              >
                <span className="font-semibold">Buku Besar (General Ledger)</span>
                <ArrowUpRight className="w-4 h-4 text-red-600" />
              </button>
              <button
                onClick={() => onNavigateTab('reports', 'trial-balance')}
                className="w-full flex items-center justify-between p-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg text-xs text-slate-800 transition-colors cursor-pointer"
              >
                <span className="font-semibold">Neraca Saldo (Trial Balance)</span>
                <ArrowUpRight className="w-4 h-4 text-blue-700" />
              </button>
              <button
                onClick={() => onNavigateTab('reports', 'laba-rugi')}
                className="w-full flex items-center justify-between p-2.5 bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-lg text-xs text-slate-800 transition-colors cursor-pointer"
              >
                <span className="font-semibold">Laporan Penghasilan Komprehensif (Laba Rugi)</span>
                <ArrowUpRight className="w-4 h-4 text-red-600" />
              </button>
              <button
                onClick={() => onNavigateTab('reports', 'perubahan-modal')}
                className="w-full flex items-center justify-between p-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg text-xs text-slate-800 transition-colors cursor-pointer"
              >
                <span className="font-semibold">Laporan Perubahan Aset Neto (Modal)</span>
                <ArrowUpRight className="w-4 h-4 text-blue-700" />
              </button>
              <button
                onClick={() => onNavigateTab('reports', 'neraca')}
                className="w-full flex items-center justify-between p-2.5 bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-lg text-xs text-slate-800 transition-colors cursor-pointer"
              >
                <span className="font-semibold">Laporan Posisi Keuangan (Neraca)</span>
                <ArrowUpRight className="w-4 h-4 text-red-600" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
