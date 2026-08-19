import React from 'react';
import { Account, Transaction } from '../../types';
import { formatRupiah, calculateIncomeStatement } from '../../utils/accounting';
import { TrendingUp, TrendingDown, Layers, DollarSign } from 'lucide-react';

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
    operatingRevenueAccounts,
    totalOperatingRevenue,
    cogsAccounts,
    totalCogs,
    grossProfit,
    operatingExpenseAccounts,
    totalOperatingExpense,
    operatingProfit,
    otherRevenueAccounts,
    totalOtherRevenue,
    otherExpenseAccounts,
    totalOtherExpense,
    netOtherIncomeExpense,
    netProfit,
  } = calculateIncomeStatement(accounts, transactions, startDate, endDate);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Main Income Statement Container */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-xl overflow-hidden text-slate-200">
        <div className="p-4 bg-slate-950 border-b border-slate-700 text-center">
          {companyName && (
            <h2 className="text-lg font-black text-emerald-400 uppercase tracking-widest mb-1">
              {companyName}
            </h2>
          )}
          <h3 className="text-base font-bold text-white uppercase tracking-wider">
            Laporan Laba Rugi Komprehensif (Norma PSAK)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {startDate || endDate
              ? `Periode: ${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`
              : 'Periode Akumulasi Keseluruhan'}
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* SECTION 1: PENDAPATAN OPERASIONAL */}
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-700 font-bold text-sm text-emerald-400 uppercase">
              <span className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> 1. PENDAPATAN USAHA / OPERASIONAL
              </span>
              <span>NOMINAL (RP)</span>
            </div>

            <div className="divide-y divide-slate-800/60 my-2 space-y-0.5">
              {operatingRevenueAccounts.length === 0 ? (
                <div className="py-2 text-xs text-slate-500 italic px-2">
                  Belum ada transaksi pendapatan operasional.
                </div>
              ) : (
                operatingRevenueAccounts.map(({ account, amount }) => {
                  const isHeader = !!account.isHeader;
                  const isChild = !!account.parentCode;

                  return (
                    <div
                      key={account.id}
                      className={`py-2 flex items-center justify-between text-xs rounded transition-colors ${
                        isHeader
                          ? 'bg-emerald-950/30 border-l-2 border-emerald-500 px-2 font-bold my-1 text-emerald-300'
                          : isChild
                          ? 'pl-5 pr-2 hover:bg-slate-800/40 text-slate-200'
                          : 'px-2 hover:bg-slate-800/40 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate pr-2">
                        {isChild && <span className="text-slate-500 text-[10px] font-mono select-none">↳</span>}
                        <span className={`font-mono ${isHeader ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}>
                          {account.code}
                        </span>
                        <span className={`truncate ${isHeader ? 'font-bold text-white' : 'font-medium text-slate-200'}`}>
                          {account.name}
                        </span>
                        {isHeader && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-700/50 uppercase">
                            Induk
                          </span>
                        )}
                      </div>
                      <span className={`font-mono font-semibold shrink-0 ${isHeader ? 'text-emerald-400 font-bold' : 'text-slate-200'}`}>
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-white bg-slate-800/50 p-2.5 rounded-lg">
              <span>TOTAL PENDAPATAN OPERASIONAL</span>
              <span className="font-mono text-emerald-400 text-sm">
                {formatRupiah(totalOperatingRevenue)}
              </span>
            </div>
          </div>

          {/* SECTION 2: HARGA POKOK PENJUALAN (HPP) */}
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-700 font-bold text-sm text-amber-400 uppercase">
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4" /> 2. HARGA POKOK PENJUALAN (HPP)
              </span>
              <span>NOMINAL (RP)</span>
            </div>

            <div className="divide-y divide-slate-800/60 my-2 space-y-0.5">
              {cogsAccounts.length === 0 ? (
                <div className="py-2 text-xs text-slate-500 italic px-2">
                  Belum ada pos Harga Pokok Penjualan.
                </div>
              ) : (
                cogsAccounts.map(({ account, amount }) => {
                  const isHeader = !!account.isHeader;
                  const isChild = !!account.parentCode;

                  return (
                    <div
                      key={account.id}
                      className={`py-2 flex items-center justify-between text-xs rounded transition-colors ${
                        isHeader
                          ? 'bg-amber-950/30 border-l-2 border-amber-500 px-2 font-bold my-1 text-amber-300'
                          : isChild
                          ? 'pl-5 pr-2 hover:bg-slate-800/40 text-slate-200'
                          : 'px-2 hover:bg-slate-800/40 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate pr-2">
                        {isChild && <span className="text-slate-500 text-[10px] font-mono select-none">↳</span>}
                        <span className={`font-mono ${isHeader ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                          {account.code}
                        </span>
                        <span className={`truncate ${isHeader ? 'font-bold text-white' : 'font-medium text-slate-200'}`}>
                          {account.name}
                        </span>
                        {isHeader && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-900/60 text-amber-300 border border-amber-700/50 uppercase">
                            Induk
                          </span>
                        )}
                      </div>
                      <span className={`font-mono font-semibold shrink-0 ${isHeader ? 'text-amber-400 font-bold' : 'text-slate-200'}`}>
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-white bg-slate-800/50 p-2.5 rounded-lg">
              <span>TOTAL HARGA POKOK PENJUALAN</span>
              <span className="font-mono text-amber-400 text-sm">
                {formatRupiah(totalCogs)}
              </span>
            </div>
          </div>

          {/* GROSS PROFIT HIGHLIGHT */}
          <div className="p-3.5 bg-slate-800/80 border border-slate-700 rounded-lg flex items-center justify-between text-xs font-bold text-white">
            <span className="uppercase">{grossProfit >= 0 ? 'LABA KOTOR (GROSS PROFIT)' : 'RUGI KOTOR'}</span>
            <span className={`font-mono text-sm ${grossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatRupiah(grossProfit)}
            </span>
          </div>

          {/* SECTION 3: BEBAN OPERASIONAL */}
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-700 font-bold text-sm text-rose-400 uppercase">
              <span className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4" /> 3. BEBAN OPERASIONAL / USAHA
              </span>
              <span>NOMINAL (RP)</span>
            </div>

            <div className="divide-y divide-slate-800/60 my-2 space-y-0.5">
              {operatingExpenseAccounts.length === 0 ? (
                <div className="py-2 text-xs text-slate-500 italic px-2">
                  Belum ada transaksi beban operasional.
                </div>
              ) : (
                operatingExpenseAccounts.map(({ account, amount }) => {
                  const isHeader = !!account.isHeader;
                  const isChild = !!account.parentCode;

                  return (
                    <div
                      key={account.id}
                      className={`py-2 flex items-center justify-between text-xs rounded transition-colors ${
                        isHeader
                          ? 'bg-rose-950/30 border-l-2 border-rose-500 px-2 font-bold my-1 text-rose-300'
                          : isChild
                          ? 'pl-5 pr-2 hover:bg-slate-800/40 text-slate-200'
                          : 'px-2 hover:bg-slate-800/40 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate pr-2">
                        {isChild && <span className="text-slate-500 text-[10px] font-mono select-none">↳</span>}
                        <span className={`font-mono ${isHeader ? 'text-rose-400 font-bold' : 'text-slate-400'}`}>
                          {account.code}
                        </span>
                        <span className={`truncate ${isHeader ? 'font-bold text-white' : 'font-medium text-slate-200'}`}>
                          {account.name}
                        </span>
                        {isHeader && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-900/60 text-rose-300 border border-rose-700/50 uppercase">
                            Induk
                          </span>
                        )}
                      </div>
                      <span className={`font-mono font-semibold shrink-0 ${isHeader ? 'text-rose-400 font-bold' : 'text-slate-200'}`}>
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-white bg-slate-800/50 p-2.5 rounded-lg">
              <span>TOTAL BEBAN OPERASIONAL</span>
              <span className="font-mono text-rose-400 text-sm">
                {formatRupiah(totalOperatingExpense)}
              </span>
            </div>
          </div>

          {/* OPERATING PROFIT HIGHLIGHT */}
          <div className="p-3.5 bg-slate-800/80 border border-slate-700 rounded-lg flex items-center justify-between text-xs font-bold text-white">
            <span className="uppercase">{operatingProfit >= 0 ? 'LABA OPERASIONAL / USAHA' : 'RUGI OPERASIONAL / USAHA'}</span>
            <span className={`font-mono text-sm ${operatingProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatRupiah(operatingProfit)}
            </span>
          </div>

          {/* SECTION 4: PENDAPATAN & BEBAN LAIN-LAIN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pendapatan Lainnya */}
            <div className="bg-slate-950/60 p-3.5 border border-slate-800 rounded-lg">
              <div className="font-bold text-xs text-emerald-400 uppercase pb-1.5 border-b border-slate-800 flex items-center justify-between">
                <span>4. Pendapatan Lainnya</span>
                <span className="font-mono">{formatRupiah(totalOtherRevenue)}</span>
              </div>
              <div className="divide-y divide-slate-800/40 mt-1.5 max-h-36 overflow-y-auto space-y-0.5">
                {otherRevenueAccounts.length === 0 ? (
                  <div className="py-1 text-[11px] text-slate-500 italic">-</div>
                ) : (
                  otherRevenueAccounts.map(({ account, amount }) => {
                    const isHeader = !!account.isHeader;
                    const isChild = !!account.parentCode;

                    return (
                      <div key={account.id} className="py-1 flex justify-between text-[11px]">
                        <span className={`truncate pr-2 flex items-center gap-1 ${isHeader ? 'font-bold text-emerald-300' : isChild ? 'pl-3 text-slate-300' : 'text-slate-300'}`}>
                          {isChild && <span className="text-slate-500 font-mono text-[9px]">↳</span>}
                          <span>{account.name}</span>
                          {isHeader && <span className="text-[8px] bg-emerald-900/60 text-emerald-300 px-1 py-0.2 rounded">Induk</span>}
                        </span>
                        <span className={`font-mono shrink-0 ${isHeader ? 'font-bold text-emerald-400' : 'text-slate-200'}`}>{formatRupiah(amount)}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Beban Lainnya */}
            <div className="bg-slate-950/60 p-3.5 border border-slate-800 rounded-lg">
              <div className="font-bold text-xs text-rose-400 uppercase pb-1.5 border-b border-slate-800 flex items-center justify-between">
                <span>5. Beban Lainnya</span>
                <span className="font-mono">{formatRupiah(totalOtherExpense)}</span>
              </div>
              <div className="divide-y divide-slate-800/40 mt-1.5 max-h-36 overflow-y-auto space-y-0.5">
                {otherExpenseAccounts.length === 0 ? (
                  <div className="py-1 text-[11px] text-slate-500 italic">-</div>
                ) : (
                  otherExpenseAccounts.map(({ account, amount }) => {
                    const isHeader = !!account.isHeader;
                    const isChild = !!account.parentCode;

                    return (
                      <div key={account.id} className="py-1 flex justify-between text-[11px]">
                        <span className={`truncate pr-2 flex items-center gap-1 ${isHeader ? 'font-bold text-rose-300' : isChild ? 'pl-3 text-slate-300' : 'text-slate-300'}`}>
                          {isChild && <span className="text-slate-500 font-mono text-[9px]">↳</span>}
                          <span>{account.name}</span>
                          {isHeader && <span className="text-[8px] bg-rose-900/60 text-rose-300 px-1 py-0.2 rounded">Induk</span>}
                        </span>
                        <span className={`font-mono shrink-0 ${isHeader ? 'font-bold text-rose-400' : 'text-slate-200'}`}>{formatRupiah(amount)}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* SECTION 5: LABA / RUGI BERSIH */}
          <div className="p-4 bg-slate-950 border-2 border-slate-700 rounded-xl flex items-center justify-between text-sm font-extrabold text-white shadow-lg">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-400" />
              <span className="uppercase tracking-wider">LABA / (RUGI) BERSIH TAHUN/PERIODE BERJALAN</span>
            </div>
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

