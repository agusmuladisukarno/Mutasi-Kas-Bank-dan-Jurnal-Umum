import React from 'react';
import { Account, Transaction } from '../../types';
import { formatRupiah, calculateAccountBalances } from '../../utils/accounting';

interface TrialBalanceProps {
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  startDate?: string;
  endDate?: string;
}

export const TrialBalance: React.FC<TrialBalanceProps> = ({
  accounts,
  transactions,
  companyName,
  startDate,
  endDate,
}) => {
  const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);

  const sortedAccounts = [...accounts].sort((a, b) => a.code.localeCompare(b.code));

  let totalDebit = 0;
  let totalCredit = 0;

  const rows = sortedAccounts.map((acc) => {
    const bal = balanceMap.get(acc.id);
    const ending = bal ? bal.endingBalance : acc.initialBalance;

    let debitAmount = 0;
    let creditAmount = 0;

    if (acc.normalBalance === 'DEBIT') {
      if (ending >= 0) {
        debitAmount = ending;
      } else {
        creditAmount = Math.abs(ending);
      }
    } else {
      if (ending >= 0) {
        creditAmount = ending;
      } else {
        debitAmount = Math.abs(ending);
      }
    }

    // Only sum non-header accounts to keep Trial Balance total balanced without duplication
    if (!acc.isHeader) {
      totalDebit += debitAmount;
      totalCredit += creditAmount;
    }

    return {
      account: acc,
      debitAmount,
      creditAmount,
    };
  });

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="border border-slate-700/80 rounded-xl overflow-hidden bg-slate-900/60 shadow-sm">
        <div className="p-4 bg-slate-950 border-b border-slate-700 text-center">
          {companyName && (
            <h2 className="text-lg font-black text-emerald-400 uppercase tracking-widest mb-1">
              {companyName}
            </h2>
          )}
          <h3 className="text-base font-bold text-white uppercase tracking-wider">
            Laporan Neraca Saldo (Trial Balance)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {startDate || endDate
              ? `Periode: ${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`
              : 'Periode Akumulasi Keseluruhan'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-700 text-slate-400 uppercase text-[10px] font-semibold">
                <th className="py-3 px-4">Kode Akun</th>
                <th className="py-3 px-4">Nama Akun</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 text-center">Saldo Normal</th>
                <th className="py-3 px-4 text-right">Debit (Rp)</th>
                <th className="py-3 px-4 text-right">Kredit (Rp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-200 font-mono">
              {rows.map(({ account, debitAmount, creditAmount }) => {
                const isHeader = !!account.isHeader;
                const isChild = !!account.parentCode;

                return (
                  <tr
                    key={account.id}
                    className={`transition-colors ${
                      isHeader
                        ? 'bg-slate-800/70 font-bold text-white'
                        : 'hover:bg-slate-700/30'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      <div className="flex items-center gap-1.5">
                        <span>{account.code}</span>
                        {isHeader && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-700/50 uppercase font-sans font-bold">
                            Induk
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <div className="flex items-center gap-1.5">
                        {isChild && <span className="text-slate-500 font-mono text-xs select-none">↳</span>}
                        <span className={`${isHeader ? 'font-bold text-emerald-300' : isChild ? 'text-slate-300' : 'font-medium text-white'}`}>
                          {account.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {account.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-sans text-[10px] text-slate-400">
                      {account.normalBalance}
                    </td>
                    <td className={`py-3 px-4 text-right font-bold ${isHeader ? 'text-indigo-400 font-extrabold' : 'text-indigo-300'}`}>
                      {debitAmount > 0 ? formatRupiah(debitAmount) : '-'}
                    </td>
                    <td className={`py-3 px-4 text-right font-bold ${isHeader ? 'text-amber-400 font-extrabold' : 'text-amber-300'}`}>
                      {creditAmount > 0 ? formatRupiah(creditAmount) : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-900 border-t border-slate-700 font-bold text-white font-mono">
                <td colSpan={4} className="py-3.5 px-4 text-right uppercase text-[10px] tracking-wider text-slate-400">
                  Total Neraca Saldo
                </td>
                <td className="py-3.5 px-4 text-right text-indigo-400 text-sm">
                  {formatRupiah(totalDebit)}
                </td>
                <td className="py-3.5 px-4 text-right text-amber-400 text-sm">
                  {formatRupiah(totalCredit)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
