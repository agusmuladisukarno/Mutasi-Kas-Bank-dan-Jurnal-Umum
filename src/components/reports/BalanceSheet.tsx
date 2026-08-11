import React from 'react';
import { Account, Transaction } from '../../types';
import { formatRupiah, calculateBalanceSheet } from '../../utils/accounting';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface BalanceSheetProps {
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  asOfDate?: string;
}

export const BalanceSheet: React.FC<BalanceSheetProps> = ({
  accounts,
  transactions,
  companyName,
  asOfDate,
}) => {
  const {
    assetAccounts,
    totalAssets,
    liabilityAccounts,
    totalLiabilities,
    equityAccounts,
    netProfit,
    endingEquity,
    totalLiabilitiesAndEquity,
    isBalanced,
  } = calculateBalanceSheet(accounts, transactions, asOfDate);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Balance Verification Bar */}
      <div
        className={`p-4 border rounded-xl flex items-center justify-between text-xs font-bold ${
          isBalanced
            ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
            : 'bg-rose-950/40 border-rose-800 text-rose-300'
        }`}
      >
        <div className="flex items-center gap-2">
          {isBalanced ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400" />
          )}
          <div>
            <span className="text-sm font-bold block">
              Persamaan Akuntansi: ASET = KEWAJIBAN + EKUITAS ({isBalanced ? 'SEIMBANG' : 'BELUM SEIMBANG'})
            </span>
            <span className="text-[11px] font-normal text-slate-300">
              Total Aset ({formatRupiah(totalAssets)}) = Total Kewajiban + Ekuitas ({formatRupiah(totalLiabilitiesAndEquity)})
            </span>
          </div>
        </div>
      </div>

      {/* Main Balance Sheet Container */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-xl overflow-hidden text-slate-200">
        <div className="p-4 bg-slate-950 border-b border-slate-700 text-center">
          {companyName && (
            <h2 className="text-lg font-black text-emerald-400 uppercase tracking-widest mb-1">
              {companyName}
            </h2>
          )}
          <h3 className="text-base font-bold text-white uppercase tracking-wider">
            Laporan Neraca Keuangan (Balance Sheet)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Per Tanggal: {asOfDate || 'Saat Ini'}
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* LEFT SIDE: ASET (HARTA) */}
          <div className="space-y-4">
            <div className="pb-2 border-b-2 border-emerald-500 font-bold text-sm text-emerald-400 uppercase flex items-center justify-between">
              <span>ASET (HARTA)</span>
              <span>NOMINAL (RP)</span>
            </div>

            <div className="divide-y divide-slate-800 space-y-1">
              {assetAccounts.length === 0 ? (
                <div className="py-2 text-xs text-slate-500 italic">Belum ada akun aset.</div>
              ) : (
                assetAccounts.map(({ account, amount, isNonNormal }) => (
                  <div
                    key={account.id}
                    className="py-2 flex items-center justify-between text-xs hover:bg-slate-800/40 px-2 rounded"
                  >
                    <div>
                      <span className="font-mono text-slate-400 mr-2">{account.code}</span>
                      <span className="font-medium text-white">{account.name}</span>
                      {isNonNormal && (
                        <span className="ml-1.5 text-[10px] text-rose-400 font-mono">(Saldo K)</span>
                      )}
                    </div>
                    <span
                      className={`font-mono font-semibold ${
                        amount < 0 ? 'text-rose-400' : 'text-slate-200'
                      }`}
                    >
                      {formatRupiah(amount)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t-2 border-slate-700 flex items-center justify-between text-sm font-extrabold text-white bg-emerald-950/40 p-3 rounded-lg border border-emerald-800/60">
              <span>TOTAL ASET</span>
              <span className="font-mono text-emerald-400">{formatRupiah(totalAssets)}</span>
            </div>
          </div>

          {/* RIGHT SIDE: KEWAJIBAN & EKUITAS */}
          <div className="space-y-6">
            {/* KEWAJIBAN */}
            <div className="space-y-3">
              <div className="pb-2 border-b-2 border-amber-500 font-bold text-sm text-amber-400 uppercase flex items-center justify-between">
                <span>KEWAJIBAN (UTANG)</span>
                <span>NOMINAL (RP)</span>
              </div>

              <div className="divide-y divide-slate-800">
                {liabilityAccounts.length === 0 ? (
                  <div className="py-2 text-xs text-slate-500 italic">Belum ada utang.</div>
                ) : (
                  liabilityAccounts.map(({ account, amount, isNonNormal }) => (
                    <div
                      key={account.id}
                      className="py-2 flex items-center justify-between text-xs hover:bg-slate-800/40 px-2 rounded"
                    >
                      <div>
                        <span className="font-mono text-slate-400 mr-2">{account.code}</span>
                        <span className="font-medium text-white">{account.name}</span>
                        {isNonNormal && (
                          <span className="ml-1.5 text-[10px] text-rose-400 font-mono">(Saldo D)</span>
                        )}
                      </div>
                      <span
                        className={`font-mono font-semibold ${
                          amount < 0 ? 'text-rose-400' : 'text-slate-200'
                        }`}
                      >
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-slate-300 bg-slate-800/40 p-2.5 rounded">
                <span>TOTAL KEWAJIBAN</span>
                <span className="font-mono text-amber-300">{formatRupiah(totalLiabilities)}</span>
              </div>
            </div>

            {/* EKUITAS */}
            <div className="space-y-3">
              <div className="pb-2 border-b-2 border-indigo-500 font-bold text-sm text-indigo-400 uppercase flex items-center justify-between">
                <span>EKUITAS (MODAL)</span>
                <span>NOMINAL (RP)</span>
              </div>

              <div className="divide-y divide-slate-800 space-y-1">
                {/* Regular Equity Accounts */}
                {equityAccounts.map(({ account, amount, isNonNormal }) => (
                  <div
                    key={account.id}
                    className="py-2 flex items-center justify-between text-xs hover:bg-slate-800/40 px-2 rounded"
                  >
                    <div>
                      <span className="font-mono text-slate-400 mr-2">{account.code}</span>
                      <span className="font-medium text-white">{account.name}</span>
                      {isNonNormal && (
                        <span className="ml-1.5 text-[10px] text-rose-400 font-mono">(Pengurang)</span>
                      )}
                    </div>
                    <span
                      className={`font-mono font-semibold ${
                        amount < 0 ? 'text-rose-400' : 'text-slate-200'
                      }`}
                    >
                      {formatRupiah(amount)}
                    </span>
                  </div>
                ))}

                {/* Laba / Rugi Berjalan Line Item */}
                <div className="py-2 flex items-center justify-between text-xs hover:bg-slate-800/40 px-2 rounded bg-indigo-950/20">
                  <div>
                    <span className="font-mono text-indigo-400 mr-2">3-9000</span>
                    <span className="font-bold text-indigo-200">
                      Laba / (Rugi) Berjalan Periode Ini
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold ${
                      netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatRupiah(netProfit)}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-slate-300 bg-slate-800/40 p-2.5 rounded">
                <span>TOTAL EKUITAS</span>
                <span className="font-mono text-indigo-300">{formatRupiah(endingEquity)}</span>
              </div>
            </div>

            {/* TOTAL KEWAJIBAN + EKUITAS */}
            <div className="pt-3 border-t-2 border-slate-700 flex items-center justify-between text-sm font-extrabold text-white bg-indigo-950/40 p-3 rounded-lg border border-indigo-800/60">
              <span>TOTAL KEWAJIBAN & EKUITAS</span>
              <span className="font-mono text-indigo-400">
                {formatRupiah(totalLiabilitiesAndEquity)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
