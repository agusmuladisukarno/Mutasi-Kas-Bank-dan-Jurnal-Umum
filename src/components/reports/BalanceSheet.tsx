import React from 'react';
import { Account, Transaction } from '../../types';
import { formatRupiah, calculateBalanceSheet } from '../../utils/accounting';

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
    currentAssetAccounts,
    totalCurrentAssets,
    fixedAssetAccounts,
    totalFixedAssets,
    totalAssets,
    currentLiabilityAccounts,
    totalCurrentLiabilities,
    longTermLiabilityAccounts,
    totalLongTermLiabilities,
    totalLiabilities,
    equityAccounts,
    netProfit,
    endingEquity,
    totalLiabilitiesAndEquity,
  } = calculateBalanceSheet(accounts, transactions, asOfDate);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Main Balance Sheet Container */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-xl overflow-hidden text-slate-200">
        <div className="p-4 bg-slate-950 border-b border-slate-700 text-center">
          {companyName && (
            <h2 className="text-lg font-black text-emerald-400 uppercase tracking-widest mb-1">
              {companyName}
            </h2>
          )}
          <h3 className="text-base font-bold text-white uppercase tracking-wider">
            Laporan Posisi Keuangan (Neraca - Norma PSAK)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Per Tanggal: {asOfDate || 'Saat Ini'}
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* LEFT SIDE: ASET (HARTA) */}
          <div className="space-y-6">
            <div className="pb-2 border-b-2 border-emerald-500 font-bold text-sm text-emerald-400 uppercase flex items-center justify-between">
              <span>AKTIVA (ASET)</span>
              <span>NOMINAL (RP)</span>
            </div>

            {/* 1. ASET LANCAR */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider bg-slate-800/60 px-2.5 py-1.5 rounded flex justify-between">
                <span>1. ASET LANCAR</span>
                <span className="font-mono">{formatRupiah(totalCurrentAssets)}</span>
              </div>
              <div className="divide-y divide-slate-800/60 pl-1 space-y-0.5">
                {currentAssetAccounts.length === 0 ? (
                  <div className="py-2 text-xs text-slate-500 italic">Belum ada akun aset lancar.</div>
                ) : (
                  currentAssetAccounts.map(({ account, amount, isNonNormal }) => {
                    const isHeader = !!account.isHeader;
                    const isChild = !!account.parentCode;

                    return (
                      <div
                        key={account.id}
                        className={`py-1.5 flex items-center justify-between text-xs rounded transition-colors ${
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
                          {isNonNormal && (
                            <span className="text-[10px] text-rose-400 font-mono">(Saldo K)</span>
                          )}
                        </div>
                        <span
                          className={`font-mono font-semibold shrink-0 ${
                            isHeader
                              ? 'text-emerald-400 font-bold'
                              : amount < 0
                              ? 'text-rose-400'
                              : 'text-slate-200'
                          }`}
                        >
                          {formatRupiah(amount)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* 2. ASET TETAP & TIDAK LANCAR */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-teal-300 uppercase tracking-wider bg-slate-800/60 px-2.5 py-1.5 rounded flex justify-between">
                <span>2. ASET TETAP &amp; TIDAK LANCAR</span>
                <span className="font-mono">{formatRupiah(totalFixedAssets)}</span>
              </div>
              <div className="divide-y divide-slate-800/60 pl-1 space-y-0.5">
                {fixedAssetAccounts.length === 0 ? (
                  <div className="py-2 text-xs text-slate-500 italic">Belum ada akun aset tetap.</div>
                ) : (
                  fixedAssetAccounts.map(({ account, amount, isNonNormal }) => {
                    const isHeader = !!account.isHeader;
                    const isChild = !!account.parentCode;

                    return (
                      <div
                        key={account.id}
                        className={`py-1.5 flex items-center justify-between text-xs rounded transition-colors ${
                          isHeader
                            ? 'bg-teal-950/30 border-l-2 border-teal-500 px-2 font-bold my-1 text-teal-300'
                            : isChild
                            ? 'pl-5 pr-2 hover:bg-slate-800/40 text-slate-200'
                            : 'px-2 hover:bg-slate-800/40 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate pr-2">
                          {isChild && <span className="text-slate-500 text-[10px] font-mono select-none">↳</span>}
                          <span className={`font-mono ${isHeader ? 'text-teal-400 font-bold' : 'text-slate-400'}`}>
                            {account.code}
                          </span>
                          <span className={`truncate ${isHeader ? 'font-bold text-white' : 'font-medium text-slate-200'}`}>
                            {account.name}
                          </span>
                          {isHeader && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-teal-900/60 text-teal-300 border border-teal-700/50 uppercase">
                              Induk
                            </span>
                          )}
                          {isNonNormal && (
                            <span className="text-[10px] text-rose-400 font-mono">(Akumulasi / Min)</span>
                          )}
                        </div>
                        <span
                          className={`font-mono font-semibold shrink-0 ${
                            isHeader
                              ? 'text-teal-400 font-bold'
                              : amount < 0
                              ? 'text-rose-400'
                              : 'text-slate-200'
                          }`}
                        >
                          {formatRupiah(amount)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="pt-3 border-t-2 border-slate-700 flex items-center justify-between text-sm font-extrabold text-white bg-emerald-950/40 p-3 rounded-lg border border-emerald-800/60 shadow">
              <span>TOTAL ASET (AKTIVA)</span>
              <span className="font-mono text-emerald-400 text-base">{formatRupiah(totalAssets)}</span>
            </div>
          </div>

          {/* RIGHT SIDE: KEWAJIBAN & EKUITAS */}
          <div className="space-y-6">
            {/* KEWAJIBAN */}
            <div className="space-y-4">
              <div className="pb-2 border-b-2 border-amber-500 font-bold text-sm text-amber-400 uppercase flex items-center justify-between">
                <span>PASSIVA: KEWAJIBAN (UTANG)</span>
                <span>NOMINAL (RP)</span>
              </div>

              {/* 3. UTANG LANCAR */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-300 uppercase tracking-wider bg-slate-800/60 px-2.5 py-1.5 rounded flex justify-between">
                  <span>3. UTANG LANCAR (JK. PENDEK)</span>
                  <span className="font-mono">{formatRupiah(totalCurrentLiabilities)}</span>
                </div>
                <div className="divide-y divide-slate-800/60 pl-1 space-y-0.5">
                  {currentLiabilityAccounts.length === 0 ? (
                    <div className="py-2 text-xs text-slate-500 italic">Belum ada utang lancar.</div>
                  ) : (
                    currentLiabilityAccounts.map(({ account, amount, isNonNormal }) => {
                      const isHeader = !!account.isHeader;
                      const isChild = !!account.parentCode;

                      return (
                        <div
                          key={account.id}
                          className={`py-1.5 flex items-center justify-between text-xs rounded transition-colors ${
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
                            {isNonNormal && (
                              <span className="text-[10px] text-rose-400 font-mono">(Saldo D)</span>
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
              </div>

              {/* 4. UTANG JANGKA PANJANG */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-orange-300 uppercase tracking-wider bg-slate-800/60 px-2.5 py-1.5 rounded flex justify-between">
                  <span>4. UTANG JANGKA PANJANG</span>
                  <span className="font-mono">{formatRupiah(totalLongTermLiabilities)}</span>
                </div>
                <div className="divide-y divide-slate-800/60 pl-1 space-y-0.5">
                  {longTermLiabilityAccounts.length === 0 ? (
                    <div className="py-2 text-xs text-slate-500 italic">Belum ada utang jangka panjang.</div>
                  ) : (
                    longTermLiabilityAccounts.map(({ account, amount, isNonNormal }) => {
                      const isHeader = !!account.isHeader;
                      const isChild = !!account.parentCode;

                      return (
                        <div
                          key={account.id}
                          className={`py-1.5 flex items-center justify-between text-xs rounded transition-colors ${
                            isHeader
                              ? 'bg-orange-950/30 border-l-2 border-orange-500 px-2 font-bold my-1 text-orange-300'
                              : isChild
                              ? 'pl-5 pr-2 hover:bg-slate-800/40 text-slate-200'
                              : 'px-2 hover:bg-slate-800/40 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 truncate pr-2">
                            {isChild && <span className="text-slate-500 text-[10px] font-mono select-none">↳</span>}
                            <span className={`font-mono ${isHeader ? 'text-orange-400 font-bold' : 'text-slate-400'}`}>
                              {account.code}
                            </span>
                            <span className={`truncate ${isHeader ? 'font-bold text-white' : 'font-medium text-slate-200'}`}>
                              {account.name}
                            </span>
                            {isHeader && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-orange-900/60 text-orange-300 border border-orange-700/50 uppercase">
                                Induk
                              </span>
                            )}
                            {isNonNormal && (
                              <span className="text-[10px] text-rose-400 font-mono">(Saldo D)</span>
                            )}
                          </div>
                          <span className={`font-mono font-semibold shrink-0 ${isHeader ? 'text-orange-400 font-bold' : 'text-slate-200'}`}>
                            {formatRupiah(amount)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs font-bold text-slate-300 bg-slate-800/40 p-2.5 rounded">
                <span>TOTAL KEWAJIBAN</span>
                <span className="font-mono text-amber-300">{formatRupiah(totalLiabilities)}</span>
              </div>
            </div>

            {/* EKUITAS */}
            <div className="space-y-3">
              <div className="pb-2 border-b-2 border-indigo-500 font-bold text-sm text-indigo-400 uppercase flex items-center justify-between">
                <span>5. EKUITAS (MODAL)</span>
                <span>NOMINAL (RP)</span>
              </div>

              <div className="divide-y divide-slate-800 space-y-1">
                {/* Regular Equity Accounts */}
                {equityAccounts.map(({ account, amount, isNonNormal }) => {
                  const isHeader = !!account.isHeader;
                  const isChild = !!account.parentCode;

                  return (
                    <div
                      key={account.id}
                      className={`py-2 flex items-center justify-between text-xs rounded transition-colors ${
                        isHeader
                          ? 'bg-indigo-950/30 border-l-2 border-indigo-500 px-2 font-bold my-1 text-indigo-300'
                          : isChild
                          ? 'pl-5 pr-2 hover:bg-slate-800/40 text-slate-200'
                          : 'px-2 hover:bg-slate-800/40 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate pr-2">
                        {isChild && <span className="text-slate-500 text-[10px] font-mono select-none">↳</span>}
                        <span className={`font-mono ${isHeader ? 'text-indigo-400 font-bold' : 'text-slate-400'}`}>
                          {account.code}
                        </span>
                        <span className={`truncate ${isHeader ? 'font-bold text-white' : 'font-medium text-slate-200'}`}>
                          {account.name}
                        </span>
                        {isHeader && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-900/60 text-indigo-300 border border-indigo-700/50 uppercase">
                            Induk
                          </span>
                        )}
                        {isNonNormal && (
                          <span className="text-[10px] text-rose-400 font-mono">(Pengurang)</span>
                        )}
                      </div>
                      <span
                        className={`font-mono font-semibold shrink-0 ${
                          isHeader
                            ? 'text-indigo-400 font-bold'
                            : amount < 0
                            ? 'text-rose-400'
                            : 'text-slate-200'
                        }`}
                      >
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  );
                })}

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
                <span>TOTAL EKUITAS (MODAL AKHIR)</span>
                <span className="font-mono text-indigo-300">{formatRupiah(endingEquity)}</span>
              </div>
            </div>

            {/* TOTAL KEWAJIBAN + EKUITAS */}
            <div className="pt-3 border-t-2 border-slate-700 flex items-center justify-between text-sm font-extrabold text-white bg-indigo-950/40 p-3 rounded-lg border border-indigo-800/60 shadow">
              <span>TOTAL KEWAJIBAN &amp; EKUITAS (PASSIVA)</span>
              <span className="font-mono text-indigo-400 text-base">
                {formatRupiah(totalLiabilitiesAndEquity)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

