import React, { useState } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import { Account, Transaction } from '../../types';
import { formatRupiah, getGeneralLedger } from '../../utils/accounting';
import { SearchableAccountSelect } from '../common/SearchableAccountSelect';

interface GeneralLedgerProps {
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  startDate?: string;
  endDate?: string;
}

export const GeneralLedger: React.FC<GeneralLedgerProps> = ({
  accounts,
  transactions,
  companyName,
  startDate,
  endDate,
}) => {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts[0]?.id || ''
  );

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);

  if (!selectedAccount) {
    return (
      <div className="p-8 text-center text-slate-400">
        Belum ada akun yang dipilih.
      </div>
    );
  }

  const { openingBalance, entries, endingBalance } = getGeneralLedger(
    selectedAccount,
    transactions,
    startDate,
    endDate,
    accounts
  );

  return (
    <div className="space-y-4">
      {/* Account Selector */}
      <div className="p-4 bg-slate-900/80 border border-slate-700/80 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="w-full sm:w-96">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Pilih / Cari Akun Buku Besar
          </label>
          <SearchableAccountSelect
            accounts={[...accounts].sort((a, b) => a.code.localeCompare(b.code))}
            value={selectedAccountId}
            onChange={(val) => val && setSelectedAccountId(val)}
            placeholder="-- Cari Akun Buku Besar --"
            required
            size="md"
          />
        </div>

        <div className="text-right">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">
            Kategori & Saldo Normal
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {selectedAccount.category} | Normal: {selectedAccount.normalBalance}
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="border border-slate-700/80 rounded-xl overflow-hidden bg-slate-900/60 shadow-sm">
        <div className="p-4 bg-slate-900 border-b border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            {companyName && (
              <span className="text-xs font-black text-emerald-400 uppercase tracking-widest block mb-0.5">
                {companyName}
              </span>
            )}
            <h3 className="text-sm font-bold text-white">
              Buku Besar: <span className="font-mono text-emerald-400">{selectedAccount.code}</span> - {selectedAccount.name}
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono shrink-0">
            Saldo Awal: <strong className="text-white">{formatRupiah(openingBalance)}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-700 text-slate-400 uppercase text-[10px] font-semibold">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">No. Bukti</th>
                <th className="py-3 px-4">Keterangan</th>
                <th className="py-3 px-4 text-right">Debit (Rp)</th>
                <th className="py-3 px-4 text-right">Kredit (Rp)</th>
                <th className="py-3 px-4 text-right">Saldo Kumulatif (Rp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-200 font-mono">
              {/* Row Saldo Awal */}
              <tr className="bg-slate-800/40 text-slate-400 italic">
                <td className="py-2.5 px-4">{startDate || '-'}</td>
                <td className="py-2.5 px-4">-</td>
                <td className="py-2.5 px-4 font-sans font-medium">Saldo Awal Periode</td>
                <td className="py-2.5 px-4 text-right">-</td>
                <td className="py-2.5 px-4 text-right">-</td>
                <td className="py-2.5 px-4 text-right font-bold text-slate-200">
                  {formatRupiah(openingBalance)}
                </td>
              </tr>

              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-sans">
                    Tidak ada mutasi transaksi pada periode ini untuk akun ini.
                  </td>
                </tr>
              ) : (
                entries.map((entry, idx) => {
                  const isUrl = entry.description && (entry.description.startsWith('http://') || entry.description.startsWith('https://') || entry.description.startsWith('www.'));
                  const urlTarget = entry.description.startsWith('http') ? entry.description : `https://${entry.description}`;

                  return (
                    <tr key={idx} className="hover:bg-slate-700/30 transition-colors">
                      <td className="py-3 px-4 text-slate-300 font-sans">{entry.date}</td>
                      <td className="py-3 px-4 text-emerald-400 font-bold">{entry.transactionNo}</td>
                      <td className="py-3 px-4 font-sans text-white">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{entry.description}</span>
                          {isUrl && (
                            <a
                              href={urlTarget}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-400 hover:text-blue-300 underline inline-flex items-center gap-0.5 text-[10px] bg-slate-900 px-1.5 py-0.5 rounded border border-blue-900"
                              title="Buka link"
                            >
                              <ExternalLink className="w-2.5 h-2.5" />
                              <span>Link</span>
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-indigo-300">
                        {entry.debit > 0 ? formatRupiah(entry.debit) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right text-amber-300">
                        {entry.credit > 0 ? formatRupiah(entry.credit) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-white">
                        {formatRupiah(entry.runningBalance)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-900 border-t border-slate-700 font-bold text-white font-mono">
                <td colSpan={5} className="py-3.5 px-4 text-right uppercase text-[10px] tracking-wider text-slate-400">
                  Saldo Akhir Periode ({selectedAccount.code})
                </td>
                <td className="py-3.5 px-4 text-right text-emerald-400 text-sm">
                  {formatRupiah(endingBalance)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
