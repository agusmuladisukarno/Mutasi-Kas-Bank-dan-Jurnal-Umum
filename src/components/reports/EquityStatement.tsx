import React from 'react';
import { Account, Transaction } from '../../types';
import { formatRupiah, calculateEquityStatement } from '../../utils/accounting';

interface EquityStatementProps {
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  startDate?: string;
  endDate?: string;
}

export const EquityStatement: React.FC<EquityStatementProps> = ({
  accounts,
  transactions,
  companyName,
  startDate,
  endDate,
}) => {
  const {
    initialCapital,
    capitalInsertions,
    netProfit,
    totalPrive,
    endingCapital,
  } = calculateEquityStatement(accounts, transactions, startDate, endDate);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-xl overflow-hidden text-slate-200">
        <div className="p-4 bg-slate-950 border-b border-slate-700 text-center">
          {companyName && (
            <h2 className="text-lg font-black text-emerald-400 uppercase tracking-widest mb-1">
              {companyName}
            </h2>
          )}
          <h3 className="text-base font-bold text-white uppercase tracking-wider">
            Laporan Perubahan Modal (Statement of Changes in Equity)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {startDate || endDate
              ? `Periode: ${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`
              : 'Periode Akumulasi Keseluruhan'}
          </p>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-3 font-mono text-xs">
            {/* Modal Awal */}
            <div className="py-2.5 px-3 bg-slate-800/60 rounded-lg flex items-center justify-between font-bold text-white">
              <span>Modal Awal Pemilik</span>
              <span className="text-emerald-400">{formatRupiah(initialCapital)}</span>
            </div>

            {/* Tambahan Modal */}
            {capitalInsertions > 0 && (
              <div className="py-2 px-3 flex items-center justify-between text-slate-300">
                <span className="font-sans">Setoran Modal Tambahan Periode Ini</span>
                <span>{formatRupiah(capitalInsertions)}</span>
              </div>
            )}

            {/* Laba / Rugi Bersih */}
            <div className="py-2 px-3 flex items-center justify-between text-slate-300">
              <span className="font-sans">
                {netProfit >= 0 ? 'Laba Bersih Periode Ini (+)' : 'Rugi Bersih Periode Ini (-)'}
              </span>
              <span className={netProfit >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                {formatRupiah(netProfit)}
              </span>
            </div>

            {/* Prive */}
            <div className="py-2 px-3 flex items-center justify-between text-slate-300">
              <span className="font-sans">Prive / Penarikan Pribadi Pemilik (-)</span>
              <span className="text-rose-400 font-bold">
                {formatRupiah(-totalPrive)}
              </span>
            </div>

            {/* Total Perubahan Modal */}
            <div className="py-2 px-3 border-t border-slate-700/80 flex items-center justify-between text-slate-400 font-bold">
              <span className="font-sans uppercase text-[11px]">Kenaikan / (Penurunan) Modal Bersih</span>
              <span>{formatRupiah(netProfit - totalPrive)}</span>
            </div>

            {/* Modal Akhir */}
            <div className="py-3 px-4 bg-emerald-950/60 border border-emerald-800/80 rounded-xl flex items-center justify-between text-sm font-extrabold text-white">
              <span className="font-sans uppercase tracking-wider">Modal Akhir Pemilik (Ending Equity)</span>
              <span className="text-emerald-400 text-base">
                {formatRupiah(endingCapital)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
