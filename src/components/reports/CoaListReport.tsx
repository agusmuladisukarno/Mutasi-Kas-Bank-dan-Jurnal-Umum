import React, { useState } from 'react';
import { Account, AccountCategory, Transaction } from '../../types';
import { formatRupiah, calculateAccountBalances } from '../../utils/accounting';
import {
  FolderTree,
  Search,
  Wallet,
  CheckCircle2,
  Ban,
  Filter,
  Layers,
  Sparkles,
} from 'lucide-react';

interface CoaListReportProps {
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  startDate?: string;
  endDate?: string;
}

export const CoaListReport: React.FC<CoaListReportProps> = ({
  accounts,
  transactions,
  companyName,
  startDate,
  endDate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AccountCategory | 'ALL'>('ALL');
  const [cashBankFilter, setCashBankFilter] = useState<'ALL' | 'CASH_BANK' | 'REGULAR'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);

  // Filter accounts
  const filteredAccounts = accounts
    .filter((acc) => {
      if (selectedCategory !== 'ALL' && acc.category !== selectedCategory) return false;
      if (cashBankFilter === 'CASH_BANK' && !acc.isCashBank) return false;
      if (cashBankFilter === 'REGULAR' && acc.isCashBank) return false;
      if (statusFilter === 'ACTIVE' && acc.isActive === false) return false;
      if (statusFilter === 'INACTIVE' && acc.isActive !== false) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          acc.code.toLowerCase().includes(q) ||
          acc.name.toLowerCase().includes(q) ||
          acc.category.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => a.code.localeCompare(b.code));

  // Totals calculation
  let totalInitialBalance = 0;
  let totalDebitMut = 0;
  let totalCreditMut = 0;
  let totalEndingBalance = 0;

  filteredAccounts.forEach((acc) => {
    const bal = balanceMap.get(acc.id);
    if (bal) {
      totalInitialBalance += bal.initialBalance;
      totalDebitMut += bal.totalDebit;
      totalCreditMut += bal.totalCredit;
      totalEndingBalance += bal.endingBalance;
    } else {
      totalInitialBalance += acc.initialBalance;
      totalEndingBalance += acc.initialBalance;
    }
  });

  const categoryStats = {
    ASET: accounts.filter((a) => a.category === 'ASET').length,
    KEWAJIBAN: accounts.filter((a) => a.category === 'KEWAJIBAN').length,
    EKUITAS: accounts.filter((a) => a.category === 'EKUITAS').length,
    PENDAPATAN: accounts.filter((a) => a.category === 'PENDAPATAN').length,
    BEBAN: accounts.filter((a) => a.category === 'BEBAN').length,
  };

  const getCategoryBadgeClass = (cat: AccountCategory) => {
    switch (cat) {
      case 'ASET':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'KEWAJIBAN':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'EKUITAS':
        return 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30';
      case 'PENDAPATAN':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'BEBAN':
        return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Summary Controls (Screen only) */}
      <div className="print:hidden space-y-4">
        {/* Category Stats Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {(
            [
              { cat: 'ASET', name: '1. Aset' },
              { cat: 'KEWAJIBAN', name: '2. Kewajiban' },
              { cat: 'EKUITAS', name: '3. Ekuitas' },
              { cat: 'PENDAPATAN', name: '4. Pendapatan' },
              { cat: 'BEBAN', name: '5. Beban' },
            ] as const
          ).map(({ cat, name }) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(selectedCategory === cat ? 'ALL' : cat)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-800 border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'bg-slate-900/80 border-slate-700/80 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {name}
                </span>
                <span className="text-xs font-bold text-emerald-400 px-1.5 py-0.5 rounded bg-slate-800">
                  {categoryStats[cat]} Akun
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Filter Toolbar */}
        <div className="p-4 bg-slate-900 border border-slate-700/80 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari berdasarkan Kode atau Nama Akun..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Filters dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as any)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="ASET">1 - Aset / Harta</option>
              <option value="KEWAJIBAN">2 - Kewajiban / Utang</option>
              <option value="EKUITAS">3 - Ekuitas / Modal</option>
              <option value="PENDAPATAN">4 - Pendapatan</option>
              <option value="BEBAN">5 - Beban / Biaya</option>
            </select>

            <select
              value={cashBankFilter}
              onChange={(e) => setCashBankFilter(e.target.value as any)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="ALL">Semua Jenis Tipe</option>
              <option value="CASH_BANK">Kas & Bank Sahaja</option>
              <option value="REGULAR">Akun Non-Kas</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              <option value="ACTIVE">Hanya Aktif</option>
              <option value="INACTIVE">Hanya Nonaktif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Report Table Container */}
      <div className="border border-slate-700/80 rounded-xl overflow-hidden bg-slate-900/60 shadow-sm">
        {/* Company Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-700 text-center">
          {companyName && (
            <h2 className="text-lg font-black text-emerald-400 uppercase tracking-widest mb-1">
              {companyName}
            </h2>
          )}
          <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2">
            <FolderTree className="w-5 h-5 text-emerald-400" />
            Laporan Daftar Chart of Accounts (Bagan Akun)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {startDate || endDate
              ? `Periode: ${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`
              : 'Periode Akumulasi Keseluruhan'} | Total Akun: {filteredAccounts.length}
          </p>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-950/90 border-b border-slate-700 text-slate-400 uppercase text-[10px] font-semibold tracking-wider">
                <th className="py-3 px-4">Kode Akun</th>
                <th className="py-3 px-4">Nama Akun & Deskripsi</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 text-center">Saldo Normal</th>
                <th className="py-3 px-4 text-center">Tipe / Fitur</th>
                <th className="py-3 px-4 text-right">Saldo Awal (Rp)</th>
                <th className="py-3 px-4 text-right">Mutasi Debit (Rp)</th>
                <th className="py-3 px-4 text-right">Mutasi Kredit (Rp)</th>
                <th className="py-3 px-4 text-right">Saldo Terkini (Rp)</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500 italic">
                    Tidak ada akun yang sesuai dengan kriteria filter.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const bal = balanceMap.get(acc.id);
                  const initial = bal ? bal.initialBalance : acc.initialBalance;
                  const totalDeb = bal ? bal.totalDebit : 0;
                  const totalCred = bal ? bal.totalCredit : 0;
                  const ending = bal ? bal.endingBalance : acc.initialBalance;

                  return (
                    <tr
                      key={acc.id}
                      className="hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400 whitespace-nowrap">
                        {acc.code}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{acc.name}</div>
                        {acc.description && (
                          <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                            {acc.description}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${getCategoryBadgeClass(
                            acc.category
                          )}`}
                        >
                          {acc.category}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                            acc.normalBalance === 'DEBIT'
                              ? 'bg-blue-950/60 text-blue-300 border border-blue-800/60'
                              : 'bg-purple-950/60 text-purple-300 border border-purple-800/60'
                          }`}
                        >
                          {acc.normalBalance}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {acc.isCashBank ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full">
                            <Wallet className="w-3 h-3" /> Kas & Bank
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px] font-mono">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        {formatRupiah(initial)}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        {formatRupiah(totalDeb)}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        {formatRupiah(totalCred)}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-300">
                        {formatRupiah(ending)}
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {acc.isActive !== false ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full">
                            <CheckCircle2 className="w-3 h-3" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-full">
                            <Ban className="w-3 h-3" /> Nonaktif
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Grand Total Footer */}
            {filteredAccounts.length > 0 && (
              <tfoot className="bg-slate-950/90 border-t-2 border-slate-700 font-mono font-bold text-white text-xs">
                <tr>
                  <td colSpan={5} className="py-3.5 px-4 text-right uppercase tracking-wider text-emerald-400">
                    TOTAL KESELURUHAN (RP):
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-200">
                    {formatRupiah(totalInitialBalance)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-200">
                    {formatRupiah(totalDebitMut)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-200">
                    {formatRupiah(totalCreditMut)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-300 text-sm">
                    {formatRupiah(totalEndingBalance)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
