import React from 'react';
import { Account, Transaction } from '../../types';
import { formatRupiah, calculateAccountBalances } from '../../utils/accounting';
import { CheckCircle2, AlertCircle } from 'lucide-react';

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

    totalDebit += debitAmount;
    totalCredit += creditAmount;

    return {
      account: acc,
      debitAmount,
      creditAmount,
    };
  });

  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  return (
    <div className="space-y-4">
      {/* Header Badge */}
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
              Neraca Saldo (Trial Balance) - Status:{' '}
              {isBalanced ? 'SEIMBANG' : 'TIDAK SEIMBANG'}
            </span>
            <span className="text-[11px] font-normal text-slate-300">
              {isBalanced
                ? 'Seluruh saldo debit dan kredit telah berpasangan secara akurat.'
                : 'Terdapat selisih sebesar ' + formatRupiah(Math.abs(totalDebit - totalCredit))}
            </span>
          </div>
        </div>

        <div className="text-right font-mono text-xs">
          <div>Total Debit: {formatRupiah(totalDebit)}</div>
          <div>Total Kredit: {formatRupiah(totalCredit)}</div>
        </div>
      </div>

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
              {rows.map(({ account, debitAmount, creditAmount }) => (
                <tr key={account.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                    {account.code}
                  </td>
                  <td className="py-3 px-4 font-sans font-medium text-white">
                    {account.name}
                  </td>
                  <td className="py-3 px-4 font-sans">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {account.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-sans text-[10px] text-slate-400">
                    {account.normalBalance}
                  </td>
                  <td className="py-3 px-4 text-right text-indigo-300 font-bold">
                    {debitAmount > 0 ? formatRupiah(debitAmount) : '-'}
                  </td>
                  <td className="py-3 px-4 text-right text-amber-300 font-bold">
                    {creditAmount > 0 ? formatRupiah(creditAmount) : '-'}
                  </td>
                </tr>
              ))}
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
