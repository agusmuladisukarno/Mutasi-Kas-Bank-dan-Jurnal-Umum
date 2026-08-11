import React from 'react';
import { Account, Transaction } from '../../types';
import { formatRupiah, calculateIncomeStatement } from '../../utils/accounting';
import { TrendingUp, TrendingDown, CircleDollarSign } from 'lucide-react';

interface IncomeStatementProps {
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  startDate?: string;
  endDate?: string;
}

export const IncomeStatement: React.FC<IncomeStatementProps> = ({
  accounts,
  transactions,
  companyName,
  startDate,
  endDate,
}) => {
  const {
    revenueAccounts,
    totalRevenue,
    expenseAccounts,
    totalExpense,
    netProfit,
  } = calculateIncomeStatement(accounts, transactions, startDate, endDate);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Summary Box */}
      <div
        className={`p-6 border rounded-xl flex items-center justify-between text-white ${
          netProfit >= 0
            ? 'bg-emerald-950/40 border-emerald-800'
            : 'bg-rose-950/40 border-rose-800'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`p-3 rounded-xl ${
              netProfit >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
            }`}
          >
            <CircleDollarSign className="w-8 h-8" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Hasil Operasional Periode Ini
            </span>
            <h3
              className={`text-2xl font-black ${
                netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {netProfit >= 0 ? 'LABA BERSIH: ' : 'RUGI BERSIH: '} {formatRupiah(netProfit)}
            </h3>
          </div>
        </div>

        <div className="text-right text-xs space-y-1 font-mono">
          <div className="text-emerald-400">Pendapatan: {formatRupiah(totalRevenue)}</div>
          <div className="text-rose-400">Beban: {formatRupiah(totalExpense)}</div>
        </div>
      </div>

      {/* Main Income Statement Container */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-xl overflow-hidden text-slate-200">
        <div className="p-4 bg-slate-950 border-b border-slate-700 text-center">
          {companyName && (
            <h2 className="text-lg font-black text-emerald-400 uppercase tracking-widest mb-1">
              {companyName}
            </h2>
          )}
          <h3 className="text-base font-bold text-white uppercase tracking-wider">
            Laporan Laba Rugi (Income Statement)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {startDate || endDate
              ? `Periode: ${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`
              : 'Periode Akumulasi Keseluruhan'}
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* SECTION 1: PENDAPATAN */}
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-700 font-bold text-sm text-emerald-400 uppercase">
              <span className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> PENDAPATAN OPERASIONAL
              </span>
              <span>NOMINAL (RP)</span>
            </div>

            <div className="divide-y divide-slate-800/60 my-2">
              {revenueAccounts.length === 0 ? (
                <div className="py-2 text-xs text-slate-500 italic">
                  Belum ada transaksi pendapatan.
                </div>
              ) : (
                revenueAccounts.map(({ account, amount }) => (
                  <div
                    key={account.id}
                    className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-800/40 px-2 rounded"
                  >
                    <div>
                      <span className="font-mono text-slate-400 mr-2">{account.code}</span>
                      <span className="font-medium text-white">{account.name}</span>
                    </div>
                    <span className="font-mono text-slate-200">{formatRupiah(amount)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-white bg-slate-800/50 p-2.5 rounded-lg">
              <span>TOTAL PENDAPATAN</span>
              <span className="font-mono text-emerald-400 text-sm">
                {formatRupiah(totalRevenue)}
              </span>
            </div>
          </div>

          {/* SECTION 2: BEBAN */}
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-700 font-bold text-sm text-rose-400 uppercase">
              <span className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4" /> BEBAN OPERASIONAL & BIAYA
              </span>
              <span>NOMINAL (RP)</span>
            </div>

            <div className="divide-y divide-slate-800/60 my-2">
              {expenseAccounts.length === 0 ? (
                <div className="py-2 text-xs text-slate-500 italic">
                  Belum ada transaksi beban.
                </div>
              ) : (
                expenseAccounts.map(({ account, amount }) => (
                  <div
                    key={account.id}
                    className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-800/40 px-2 rounded"
                  >
                    <div>
                      <span className="font-mono text-slate-400 mr-2">{account.code}</span>
                      <span className="font-medium text-white">{account.name}</span>
                    </div>
                    <span className="font-mono text-slate-200">{formatRupiah(amount)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-white bg-slate-800/50 p-2.5 rounded-lg">
              <span>TOTAL BEBAN OPERASIONAL</span>
              <span className="font-mono text-rose-400 text-sm">
                {formatRupiah(totalExpense)}
              </span>
            </div>
          </div>

          {/* SECTION 3: LABA / RUGI BERSIH */}
          <div className="p-4 bg-slate-950 border-2 border-slate-700 rounded-xl flex items-center justify-between text-sm font-extrabold text-white">
            <span className="uppercase tracking-wider">LABA / (RUGI) BERSIH TAHUN/PERIODE BERJALAN</span>
            <span
              className={`font-mono text-base ${
                netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatRupiah(netProfit)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
