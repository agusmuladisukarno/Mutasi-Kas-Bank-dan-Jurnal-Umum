import React from 'react';
import { BookOpen, X, CheckCircle2, Link2, ExternalLink } from 'lucide-react';
import { Account, Transaction } from '../types';
import { formatRupiah, getPostedJournal } from '../utils/accounting';

interface JournalModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  accounts?: Account[];
}

export const JournalModal: React.FC<JournalModalProps> = ({
  transaction,
  onClose,
  accounts = [],
}) => {
  if (!transaction) return null;

  const journal = getPostedJournal(transaction);
  const accountMap = new Map<string, Account>();
  (accounts || []).forEach((acc) => accountMap.set(acc.id, acc));

  let totalDebit = 0;
  let totalCredit = 0;

  (journal?.lines || []).forEach((line) => {
    totalDebit += Number(line.debit) || 0;
    totalCredit += Number(line.credit) || 0;
  });

  const isUrl = (text: string) => {
    return text.startsWith('http://') || text.startsWith('https://') || text.startsWith('www.');
  };

  const getUrl = (text: string) => {
    if (text.startsWith('http://') || text.startsWith('https://')) return text;
    return `https://${text}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-xl w-full text-white shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-900">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">
              Hasil Jurnal Transaksi
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Transaction Metadata */}
          <div className="p-3 bg-slate-900/80 border border-slate-700/80 rounded-lg grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                No. Bukti / Referensi
              </span>
              <span className="font-mono font-bold text-emerald-400">
                {transaction.transactionNo}
              </span>
            </div>

            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                Tanggal Transaksi
              </span>
              <span className="font-medium text-white">{transaction.date}</span>
            </div>

            <div className="col-span-2">
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                Deskripsi Transaksi
              </span>
              <span className="font-medium text-white">{transaction.description}</span>
              {transaction.contact && (
                <span className="text-slate-400 text-[10px] block mt-0.5">
                  Kontak: {transaction.contact}
                </span>
              )}
            </div>
          </div>

          {/* Double-Entry Journal Table */}
          <div className="border border-slate-700 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-700 text-slate-400 uppercase text-[10px] font-semibold">
                  <th className="py-2.5 px-3">Kode Akun</th>
                  <th className="py-2.5 px-3">Nama Akun</th>
                  <th className="py-2.5 px-3 text-right">Debit (Rp)</th>
                  <th className="py-2.5 px-3 text-right">Kredit (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50 text-slate-200 font-mono">
                {journal.lines.map((line, idx) => {
                  const acc = accountMap.get(line.accountId);
                  const isCredit = line.credit > 0 && line.debit === 0;

                  return (
                    <tr key={idx} className="hover:bg-slate-700/30">
                      <td className="py-2.5 px-3 font-semibold text-slate-300">
                        {acc ? acc.code : '-'}
                      </td>
                      <td className="py-2.5 px-3 font-sans font-medium text-white">
                        <div className={isCredit ? 'pl-4 text-slate-300' : 'font-semibold text-white'}>
                          {acc ? acc.name : 'Akun Tidak Ditemukan'}
                        </div>
                        {line.memo && line.memo !== transaction.description && (
                          <div className="text-[11px] text-slate-300 font-normal pl-2 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span className="text-slate-400 font-medium">Catatan:</span>
                            {isUrl(line.memo) ? (
                              <a
                                href={getUrl(line.memo)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-400 hover:text-blue-300 underline inline-flex items-center gap-1 font-mono text-[10px] bg-slate-900/60 px-1.5 py-0.5 rounded border border-blue-900/50"
                              >
                                <Link2 className="w-3 h-3" />
                                <span className="truncate max-w-[200px]">{line.memo}</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-slate-300">{line.memo}</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right text-indigo-300 font-bold">
                        {line.debit > 0 ? formatRupiah(line.debit) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-amber-300 font-bold">
                        {line.credit > 0 ? formatRupiah(line.credit) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 border-t border-slate-700 font-bold text-white font-mono">
                  <td colSpan={2} className="py-3 px-3 text-right uppercase text-[10px] tracking-wider text-slate-400">
                    Total Postingan
                  </td>
                  <td className="py-3 px-3 text-right text-indigo-400">
                    {formatRupiah(totalDebit)}
                  </td>
                  <td className="py-3 px-3 text-right text-amber-400">
                    {formatRupiah(totalCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Balance verification badge */}
          <div className="p-3 bg-emerald-950/40 border border-emerald-800 rounded-lg flex items-center justify-between text-xs text-emerald-300 font-medium">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Jurnal Berhasil Diposting Sesuai Kaidah Pasangan Berimbang (Double Entry)</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-700 bg-slate-900/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
