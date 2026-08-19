import React from 'react';
import { Account, Transaction } from '../../types';
import {
  formatRupiah,
  calculateAccountBalances,
  getGeneralLedger,
  calculateIncomeStatement,
  calculateEquityStatement,
  calculateBalanceSheet,
} from '../../utils/accounting';
import { ReportSubTab } from './ReportsContainer';

interface PrintableReportSheetProps {
  activeReport: ReportSubTab;
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  startDate?: string;
  endDate?: string;
  orientation?: 'portrait' | 'landscape';
  selectedAccountId?: string;
  includeSignatures?: boolean;
}

const formatDateIndo = (dateStr?: string) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const PrintableReportSheet: React.FC<PrintableReportSheetProps> = ({
  activeReport,
  accounts,
  transactions,
  companyName = 'SISTEM AKUNTANSI PERUSAHAAN',
  startDate,
  endDate,
  orientation = 'portrait',
  selectedAccountId = 'all',
  includeSignatures = true,
}) => {
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  let reportTitle = '';
  let periodSubtitle = 'Periode: Seluruh Data / Kumulatif';

  if (startDate && endDate) {
    periodSubtitle = `Periode: ${formatDateIndo(startDate)} s/d ${formatDateIndo(endDate)}`;
  } else if (startDate) {
    periodSubtitle = `Periode: Mulai ${formatDateIndo(startDate)}`;
  } else if (endDate) {
    periodSubtitle = `Periode: Per ${formatDateIndo(endDate)}`;
  }

  switch (activeReport) {
    case 'daftar-coa':
      reportTitle = 'DAFTAR BAGAN AKUN & SALDO (CHART OF ACCOUNTS)';
      break;
    case 'buku-besar':
      reportTitle = 'LAPORAN BUKU BESAR UTAMA (GENERAL LEDGER)';
      break;
    case 'trial-balance':
      reportTitle = 'LAPORAN NERACA SALDO (TRIAL BALANCE)';
      break;
    case 'laba-rugi':
      reportTitle = 'LAPORAN PENGHASILAN KOMPREHENSIF (LABA RUGI)';
      break;
    case 'perubahan-modal':
      reportTitle = 'LAPORAN PERUBAHAN ASET NETO (PERUBAHAN MODAL)';
      break;
    case 'neraca':
      reportTitle = 'LAPORAN POSISI KEUANGAN (NERACA)';
      break;
  }

  return (
    <div
      id="printable-report-sheet"
      className={`bg-white text-slate-900 mx-auto shadow-2xl p-6 sm:p-10 font-sans ${
        orientation === 'landscape'
          ? 'w-full max-w-[297mm] min-h-[210mm]'
          : 'w-full max-w-[210mm] min-h-[297mm]'
      }`}
      style={{
        boxSizing: 'border-box',
      }}
    >
      {/* KOP SURAT RESMI */}
      <div className="text-center pb-3 border-b-2 border-slate-900 mb-6">
        <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-slate-950 font-serif">
          {companyName}
        </h1>
        <h2 className="text-sm sm:text-base font-bold text-emerald-800 uppercase mt-1 tracking-wide">
          {reportTitle}
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600 mt-1.5 font-medium">
          <span>{periodSubtitle}</span>
          <span>&bull;</span>
          <span>Dicetak Pada: {todayStr}</span>
        </div>
        <div className="h-0.5 w-full bg-slate-400 mt-1" />
      </div>

      {/* 1. DAFTAR COA */}
      {activeReport === 'daftar-coa' && (() => {
        const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);
        const sorted = [...accounts].sort((a, b) => a.code.localeCompare(b.code));

        let sumInitial = 0;
        let sumDebit = 0;
        let sumCredit = 0;
        let sumEnding = 0;

        return (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-900 text-white font-bold text-center">
                  <th className="p-2 border border-slate-400 w-8">No</th>
                  <th className="p-2 border border-slate-400 w-16">Kode</th>
                  <th className="p-2 border border-slate-400 text-left">Nama Akun</th>
                  <th className="p-2 border border-slate-400 w-24">Kategori</th>
                  <th className="p-2 border border-slate-400 w-16">Normal</th>
                  <th className="p-2 border border-slate-400 text-right">Saldo Awal</th>
                  <th className="p-2 border border-slate-400 text-right">Debit Mutasi</th>
                  <th className="p-2 border border-slate-400 text-right">Kredit Mutasi</th>
                  <th className="p-2 border border-slate-400 text-right">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((acc, idx) => {
                  const isHeader = !!acc.isHeader;
                  const isChild = !!acc.parentCode;
                  const bal = balanceMap.get(acc.id);
                  const initB = bal ? bal.initialBalance : acc.initialBalance;
                  const debM = bal ? bal.totalDebit : 0;
                  const kreM = bal ? bal.totalCredit : 0;
                  const endB = bal ? bal.endingBalance : acc.initialBalance;

                  if (!isHeader) {
                    sumInitial += initB;
                    sumDebit += debM;
                    sumCredit += kreM;
                    sumEnding += endB;
                  }

                  return (
                    <tr
                      key={acc.id}
                      className={isHeader ? 'bg-slate-100 font-bold text-slate-900' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}
                    >
                      <td className="p-1.5 border border-slate-300 text-center text-slate-600">{idx + 1}</td>
                      <td className="p-1.5 border border-slate-300 font-mono font-bold text-slate-800">
                        {acc.code}
                        {isHeader && <span className="ml-1 text-[9px] font-bold text-emerald-800">[Induk]</span>}
                      </td>
                      <td className={`p-1.5 border border-slate-300 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-900'}`}>
                        {isChild && <span className="text-slate-400 mr-1">↳</span>}
                        {acc.name}
                      </td>
                      <td className="p-1.5 border border-slate-300 text-slate-700">{acc.category}</td>
                      <td className="p-1.5 border border-slate-300 text-center font-semibold text-slate-700">{acc.normalBalance}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono">{formatRupiah(initB)}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono text-emerald-800">{debM > 0 ? formatRupiah(debM) : '-'}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono text-rose-800">{kreM > 0 ? formatRupiah(kreM) : '-'}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono font-bold text-slate-950">{formatRupiah(endB)}</td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-200 font-bold text-slate-900">
                  <td colSpan={5} className="p-2 border border-slate-300 text-center">TOTAL KESELURUHAN</td>
                  <td className="p-2 border border-slate-300 text-right font-mono">{formatRupiah(sumInitial)}</td>
                  <td className="p-2 border border-slate-300 text-right font-mono text-emerald-900">{formatRupiah(sumDebit)}</td>
                  <td className="p-2 border border-slate-300 text-right font-mono text-rose-900">{formatRupiah(sumCredit)}</td>
                  <td className="p-2 border border-slate-300 text-right font-mono bg-slate-300">{formatRupiah(sumEnding)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* 2. BUKU BESAR */}
      {activeReport === 'buku-besar' && (() => {
        const sortedAccounts = [...accounts].sort((a, b) => a.code.localeCompare(b.code));
        let accountsToPrint: Account[] = [];
        if (selectedAccountId && selectedAccountId !== 'all') {
          const found = sortedAccounts.find((a) => a.id === selectedAccountId);
          if (found) accountsToPrint = [found];
        } else {
          accountsToPrint = sortedAccounts;
        }

        return (
          <div className="space-y-8">
            {accountsToPrint.map((account) => {
              const { openingBalance, entries, endingBalance } = getGeneralLedger(
                account,
                transactions,
                startDate,
                endDate,
                accounts
              );

              return (
                <div key={account.id} className="border border-slate-300 rounded-lg overflow-hidden break-inside-avoid mb-6">
                  {/* Account Header */}
                  <div className="bg-slate-100 p-2.5 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded mr-2">
                        {account.code}
                      </span>
                      <strong className="text-slate-900 text-sm">{account.name}</strong>
                    </div>
                    <div className="text-slate-600 flex items-center gap-3">
                      <span>Kategori: <strong>{account.category}</strong></span>
                      <span>Normal: <strong>{account.normalBalance}</strong></span>
                      <span>Saldo Awal: <strong className="font-mono">{formatRupiah(openingBalance)}</strong></span>
                    </div>
                  </div>

                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-800 text-white font-semibold text-center">
                        <th className="p-1.5 border border-slate-300 w-24">Tanggal</th>
                        <th className="p-1.5 border border-slate-300 w-28">No. Bukti</th>
                        <th className="p-1.5 border border-slate-300 text-left">Keterangan Transaksi</th>
                        <th className="p-1.5 border border-slate-300 text-right w-28">Debit (Rp)</th>
                        <th className="p-1.5 border border-slate-300 text-right w-28">Kredit (Rp)</th>
                        <th className="p-1.5 border border-slate-300 text-right w-32">Saldo Berjalan</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-slate-50 italic text-slate-600">
                        <td className="p-1.5 border border-slate-300 text-center">-</td>
                        <td className="p-1.5 border border-slate-300 text-center">-</td>
                        <td className="p-1.5 border border-slate-300">Saldo Awal Periode</td>
                        <td className="p-1.5 border border-slate-300 text-right">-</td>
                        <td className="p-1.5 border border-slate-300 text-right">-</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono font-bold text-slate-800">
                          {formatRupiah(openingBalance)}
                        </td>
                      </tr>
                      {entries.map((entry, eIdx) => (
                        <tr
                          key={`${entry.transactionId}-${eIdx}`}
                          className={eIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}
                        >
                          <td className="p-1.5 border border-slate-300 text-center whitespace-nowrap">
                            {formatDateIndo(entry.date)}
                          </td>
                          <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-700">
                            {entry.transactionNo || '-'}
                          </td>
                          <td className="p-1.5 border border-slate-300 text-slate-900 font-medium">
                            {entry.description}
                          </td>
                          <td className="p-1.5 border border-slate-300 text-right font-mono text-emerald-800">
                            {entry.debit > 0 ? formatRupiah(entry.debit) : '-'}
                          </td>
                          <td className="p-1.5 border border-slate-300 text-right font-mono text-rose-800">
                            {entry.credit > 0 ? formatRupiah(entry.credit) : '-'}
                          </td>
                          <td className="p-1.5 border border-slate-300 text-right font-mono font-bold text-slate-950">
                            {formatRupiah(entry.runningBalance)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-200 font-bold text-slate-900">
                        <td colSpan={3} className="p-2 border border-slate-300 text-right">
                          SALDO AKHIR AKUN ({account.code})
                        </td>
                        <td className="p-2 border border-slate-300 text-center">-</td>
                        <td className="p-2 border border-slate-300 text-center">-</td>
                        <td className="p-2 border border-slate-300 text-right font-mono bg-slate-300 text-slate-950">
                          {formatRupiah(endingBalance)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* 3. TRIAL BALANCE */}
      {activeReport === 'trial-balance' && (() => {
        const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);
        const sortedAccounts = [...accounts].sort((a, b) => a.code.localeCompare(b.code));

        let totalDebit = 0;
        let totalCredit = 0;

        return (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-900 text-white font-bold text-center">
                  <th className="p-2 border border-slate-400 w-10">No</th>
                  <th className="p-2 border border-slate-400 w-20">Kode</th>
                  <th className="p-2 border border-slate-400 text-left">Nama Akun</th>
                  <th className="p-2 border border-slate-400 w-28">Kategori</th>
                  <th className="p-2 border border-slate-400 w-20">Normal</th>
                  <th className="p-2 border border-slate-400 text-right w-36">Debit (Rp)</th>
                  <th className="p-2 border border-slate-400 text-right w-36">Kredit (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {sortedAccounts.map((acc, idx) => {
                  const isHeader = !!acc.isHeader;
                  const isChild = !!acc.parentCode;
                  const bal = balanceMap.get(acc.id);
                  const ending = bal ? bal.endingBalance : acc.initialBalance;

                  let debitAmount = 0;
                  let creditAmount = 0;

                  if (acc.normalBalance === 'DEBIT') {
                    if (ending >= 0) debitAmount = ending;
                    else creditAmount = Math.abs(ending);
                  } else {
                    if (ending >= 0) creditAmount = ending;
                    else debitAmount = Math.abs(ending);
                  }

                  if (!isHeader) {
                    totalDebit += debitAmount;
                    totalCredit += creditAmount;
                  }

                  return (
                    <tr
                      key={acc.id}
                      className={isHeader ? 'bg-slate-100 font-bold text-slate-900' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}
                    >
                      <td className="p-1.5 border border-slate-300 text-center text-slate-600">{idx + 1}</td>
                      <td className="p-1.5 border border-slate-300 font-mono font-bold text-slate-800">
                        {acc.code}
                        {isHeader && <span className="ml-1 text-[9px] font-bold text-emerald-800">[Induk]</span>}
                      </td>
                      <td className={`p-1.5 border border-slate-300 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-900'}`}>
                        {isChild && <span className="text-slate-400 mr-1">↳</span>}
                        {acc.name}
                      </td>
                      <td className="p-1.5 border border-slate-300 text-slate-700">{acc.category}</td>
                      <td className="p-1.5 border border-slate-300 text-center font-semibold text-slate-700">{acc.normalBalance}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono font-medium text-slate-900">
                        {debitAmount > 0 ? formatRupiah(debitAmount) : '-'}
                      </td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono font-medium text-slate-900">
                        {creditAmount > 0 ? formatRupiah(creditAmount) : '-'}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-200 font-bold text-slate-900 text-xs">
                  <td colSpan={5} className="p-2.5 border border-slate-300 text-right">TOTAL NERACA SALDO</td>
                  <td className="p-2.5 border border-slate-300 text-right font-mono">{formatRupiah(totalDebit)}</td>
                  <td className="p-2.5 border border-slate-300 text-right font-mono">{formatRupiah(totalCredit)}</td>
                </tr>
              </tbody>
            </table>

            {/* Status Balance Badge */}
            <div className="mt-4 p-3 rounded-lg border text-center font-bold text-xs" style={{
              backgroundColor: totalDebit === totalCredit ? '#ecfdf5' : '#fef2f2',
              borderColor: totalDebit === totalCredit ? '#a7f3d0' : '#fecaca',
              color: totalDebit === totalCredit ? '#065f46' : '#991b1b',
            }}>
              {totalDebit === totalCredit
                ? '✓ STATUS: NERACA SALDO SEIMBANG / BALANCE (Debit = Kredit)'
                : `⚠ STATUS: NERACA SALDO TIDAK BALANCE (Selisih: ${formatRupiah(Math.abs(totalDebit - totalCredit))})`}
            </div>
          </div>
        );
      })()}

      {/* 4. LABA RUGI */}
      {activeReport === 'laba-rugi' && (() => {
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
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold text-center">
                  <th className="p-2 border border-slate-400 text-left">Keterangan / Struktur Norma PSAK</th>
                  <th className="p-2 border border-slate-400 w-24">Kode</th>
                  <th className="p-2 border border-slate-400 text-right w-36">Subtotal (Rp)</th>
                  <th className="p-2 border border-slate-400 text-right w-40">Total (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {/* 1. PENDAPATAN OPERASIONAL */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">1. PENDAPATAN USAHA / OPERASIONAL</td>
                </tr>
                {operatingRevenueAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada pos pendapatan operasional)</td>
                  </tr>
                ) : (
                  operatingRevenueAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-emerald-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-emerald-900' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL PENDAPATAN OPERASIONAL</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold text-emerald-800">
                    {formatRupiah(totalOperatingRevenue)}
                  </td>
                </tr>

                {/* 2. HARGA POKOK PENJUALAN (HPP) */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">2. HARGA POKOK PENJUALAN (HPP)</td>
                </tr>
                {cogsAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada pos HPP)</td>
                  </tr>
                ) : (
                  cogsAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-amber-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-amber-900' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL HARGA POKOK PENJUALAN (HPP)</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold text-rose-800">
                    {formatRupiah(totalCogs)}
                  </td>
                </tr>

                {/* LABA KOTOR */}
                <tr className="bg-slate-200 font-bold text-slate-950">
                  <td colSpan={3} className="p-2.5 border border-slate-300 text-right">
                    {grossProfit >= 0 ? 'LABA KOTOR (GROSS PROFIT)' : 'RUGI KOTOR'}
                  </td>
                  <td className={`p-2.5 border border-slate-300 text-right font-mono font-bold ${grossProfit >= 0 ? 'text-emerald-900' : 'text-rose-900'}`}>
                    {formatRupiah(grossProfit)}
                  </td>
                </tr>

                {/* 3. BEBAN OPERASIONAL */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">3. BEBAN OPERASIONAL / USAHA</td>
                </tr>
                {operatingExpenseAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada pos beban operasional)</td>
                  </tr>
                ) : (
                  operatingExpenseAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-rose-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-rose-900' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL BEBAN OPERASIONAL</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold text-rose-800">
                    {formatRupiah(totalOperatingExpense)}
                  </td>
                </tr>

                {/* LABA OPERASIONAL */}
                <tr className="bg-slate-200 font-bold text-slate-950">
                  <td colSpan={3} className="p-2.5 border border-slate-300 text-right">
                    {operatingProfit >= 0 ? 'LABA OPERASIONAL / USAHA' : 'RUGI OPERASIONAL / USAHA'}
                  </td>
                  <td className={`p-2.5 border border-slate-300 text-right font-mono font-bold ${operatingProfit >= 0 ? 'text-emerald-900' : 'text-rose-900'}`}>
                    {formatRupiah(operatingProfit)}
                  </td>
                </tr>

                {/* 4. PENDAPATAN LAIN-LAIN */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">4. PENDAPATAN LAIN-LAIN (NON-OPERASIONAL)</td>
                </tr>
                {otherRevenueAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada pendapatan lain-lain)</td>
                  </tr>
                ) : (
                  otherRevenueAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-emerald-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-emerald-900' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL PENDAPATAN LAIN-LAIN</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold text-emerald-800">
                    {formatRupiah(totalOtherRevenue)}
                  </td>
                </tr>

                {/* 5. BEBAN LAIN-LAIN */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">5. BEBAN LAIN-LAIN (NON-OPERASIONAL)</td>
                </tr>
                {otherExpenseAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada beban lain-lain)</td>
                  </tr>
                ) : (
                  otherExpenseAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-rose-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-rose-900' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL BEBAN LAIN-LAIN</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold text-rose-800">
                    {formatRupiah(totalOtherExpense)}
                  </td>
                </tr>

                {/* TOTAL PENDAPATAN & BEBAN LAIN-LAIN NETTO */}
                <tr className="bg-slate-100 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL PENDAPATAN &amp; BEBAN LAIN-LAIN (NETTO)</td>
                  <td className={`p-2 border border-slate-300 text-right font-mono font-bold ${netOtherIncomeExpense >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {formatRupiah(netOtherIncomeExpense)}
                  </td>
                </tr>

                {/* Net Profit */}
                <tr
                  className="font-bold text-sm"
                  style={{
                    backgroundColor: netProfit >= 0 ? '#d1fae5' : '#fee2e2',
                    color: netProfit >= 0 ? '#065f46' : '#991b1b',
                  }}
                >
                  <td colSpan={3} className="p-3 border border-slate-400 text-right uppercase">
                    {netProfit >= 0 ? 'LABA BERSIH PERIODE BERJALAN' : 'RUGI BERSIH PERIODE BERJALAN'}
                  </td>
                  <td className="p-3 border border-slate-400 text-right font-mono text-base">
                    {formatRupiah(netProfit)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* 5. PERUBAHAN MODAL */}
      {activeReport === 'perubahan-modal' && (() => {
        const {
          initialCapital,
          capitalInsertions,
          netProfit,
          totalPrive,
          endingCapital,
        } = calculateEquityStatement(accounts, transactions, startDate, endDate);

        return (
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold text-center">
                  <th className="p-2 border border-slate-400 text-left">Komponen Perubahan Modal / Ekuitas</th>
                  <th className="p-2 border border-slate-400 text-left">Keterangan / Rincian</th>
                  <th className="p-2 border border-slate-400 text-right w-44">Jumlah (Rp)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white">
                  <td className="p-2 border border-slate-300 font-bold text-slate-800">Modal Awal Pemilik</td>
                  <td className="p-2 border border-slate-300 text-slate-600">Saldo awal ekuitas pemilik usaha</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-medium">{formatRupiah(initialCapital)}</td>
                </tr>
                <tr className="bg-slate-50">
                  <td className="p-2 border border-slate-300 font-bold text-slate-800">Setoran Modal Tambahan (+)</td>
                  <td className="p-2 border border-slate-300 text-slate-600">Tambahan investasi modal pemilik periode ini</td>
                  <td className="p-2 border border-slate-300 text-right font-mono text-emerald-800">{formatRupiah(capitalInsertions)}</td>
                </tr>
                <tr className="bg-white">
                  <td className="p-2 border border-slate-300 font-bold text-slate-800">
                    {netProfit >= 0 ? 'Laba Bersih Periode Berjalan (+)' : 'Rugi Bersih Periode Berjalan (-)'}
                  </td>
                  <td className="p-2 border border-slate-300 text-slate-600">Hasil laba / rugi komprehensif operasional</td>
                  <td className={`p-2 border border-slate-300 text-right font-mono ${netProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {formatRupiah(netProfit)}
                  </td>
                </tr>
                <tr className="bg-slate-50">
                  <td className="p-2 border border-slate-300 font-bold text-slate-800">Prive / Penarikan Pemilik (-)</td>
                  <td className="p-2 border border-slate-300 text-slate-600">Penarikan dana keperluan pribadi pemilik</td>
                  <td className="p-2 border border-slate-300 text-right font-mono text-rose-800">{formatRupiah(totalPrive)}</td>
                </tr>
                <tr className="bg-emerald-100 font-bold text-slate-950 text-sm">
                  <td colSpan={2} className="p-3 border border-slate-400 uppercase text-emerald-950">
                    MODAL AKHIR PEMILIK (EKUITAS AKHIR)
                  </td>
                  <td className="p-3 border border-slate-400 text-right font-mono text-base text-emerald-950">
                    {formatRupiah(endingCapital)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* 6. NERACA */}
      {activeReport === 'neraca' && (() => {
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
        } = calculateBalanceSheet(accounts, transactions, endDate);

        const isBalanced = Math.abs(totalAssets - totalLiabilitiesAndEquity) < 1;

        return (
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold text-center">
                  <th className="p-2 border border-slate-400 text-left">Keterangan / Pos Neraca (Norma PSAK)</th>
                  <th className="p-2 border border-slate-400 w-24">Kode</th>
                  <th className="p-2 border border-slate-400 text-right w-36">Subtotal (Rp)</th>
                  <th className="p-2 border border-slate-400 text-right w-40">Total (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {/* 1. ASET LANCAR */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">1. ASET LANCAR</td>
                </tr>
                {currentAssetAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada akun aset lancar)</td>
                  </tr>
                ) : (
                  currentAssetAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-emerald-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-slate-950' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL ASET LANCAR</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold text-slate-950">
                    {formatRupiah(totalCurrentAssets)}
                  </td>
                </tr>

                {/* 2. ASET TETAP & TIDAK LANCAR */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">2. ASET TETAP &amp; TIDAK LANCAR</td>
                </tr>
                {fixedAssetAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada akun aset tetap)</td>
                  </tr>
                ) : (
                  fixedAssetAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-emerald-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-slate-950' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL ASET TETAP &amp; TIDAK LANCAR</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold text-slate-950">
                    {formatRupiah(totalFixedAssets)}
                  </td>
                </tr>

                {/* TOTAL ASET */}
                <tr className="bg-slate-200 font-bold text-slate-900">
                  <td colSpan={3} className="p-2.5 border border-slate-300 text-right uppercase">TOTAL ASET (AKTIVA)</td>
                  <td className="p-2.5 border border-slate-300 text-right font-mono font-bold text-emerald-950">
                    {formatRupiah(totalAssets)}
                  </td>
                </tr>

                {/* 3. UTANG LANCAR */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">3. UTANG LANCAR (KEWAJIBAN JANGKA PENDEK)</td>
                </tr>
                {currentLiabilityAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada utang lancar)</td>
                  </tr>
                ) : (
                  currentLiabilityAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-amber-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-slate-950' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL UTANG LANCAR</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold">{formatRupiah(totalCurrentLiabilities)}</td>
                </tr>

                {/* 4. UTANG JANGKA PANJANG */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">4. UTANG JANGKA PANJANG</td>
                </tr>
                {longTermLiabilityAccounts.length === 0 ? (
                  <tr className="italic text-slate-500">
                    <td colSpan={4} className="p-2 border border-slate-300 pl-6">(Tidak ada utang jangka panjang)</td>
                  </tr>
                ) : (
                  longTermLiabilityAccounts.map((item) => {
                    const isHeader = !!item.account.isHeader;
                    const isChild = !!item.account.parentCode;

                    return (
                      <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                        <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                          {isChild && <span className="text-slate-400 mr-1">↳</span>}
                          {item.account.name}
                          {isHeader && <span className="ml-1 text-[9px] text-amber-800 font-bold">[Induk]</span>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                        <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-slate-950' : ''}`}>{formatRupiah(item.amount)}</td>
                        <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                      </tr>
                    );
                  })
                )}
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL UTANG JANGKA PANJANG</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold">{formatRupiah(totalLongTermLiabilities)}</td>
                </tr>

                {/* TOTAL KEWAJIBAN */}
                <tr className="bg-slate-200 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL KEWAJIBAN (UTANG)</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold">{formatRupiah(totalLiabilities)}</td>
                </tr>

                {/* 5. EKUITAS (MODAL) */}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="p-2 border border-slate-300">5. EKUITAS / MODAL</td>
                </tr>
                {equityAccounts.map((item) => {
                  const isHeader = !!item.account.isHeader;
                  const isChild = !!item.account.parentCode;

                  return (
                    <tr key={item.account.id} className={isHeader ? 'bg-slate-100 font-bold' : 'bg-white'}>
                      <td className={`p-1.5 border border-slate-300 pl-6 ${isHeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'}`}>
                        {isChild && <span className="text-slate-400 mr-1">↳</span>}
                        {item.account.name}
                        {isHeader && <span className="ml-1 text-[9px] text-indigo-800 font-bold">[Induk]</span>}
                      </td>
                      <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">{item.account.code}</td>
                      <td className={`p-1.5 border border-slate-300 text-right font-mono ${isHeader ? 'font-bold text-slate-950' : ''}`}>{formatRupiah(item.amount)}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                    </tr>
                  );
                })}
                <tr className="bg-white">
                  <td className="p-1.5 border border-slate-300 pl-6 font-medium text-slate-800">Laba / (Rugi) Berjalan Periode Ini</td>
                  <td className="p-1.5 border border-slate-300 font-mono text-center text-slate-600">-</td>
                  <td className="p-1.5 border border-slate-300 text-right font-mono">{formatRupiah(netProfit)}</td>
                  <td className="p-1.5 border border-slate-300 text-right font-mono">-</td>
                </tr>
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="p-2 border border-slate-300 text-right">TOTAL EKUITAS (MODAL AKHIR)</td>
                  <td className="p-2 border border-slate-300 text-right font-mono font-bold">{formatRupiah(endingEquity)}</td>
                </tr>

                {/* TOTAL KEWAJIBAN & EKUITAS */}
                <tr className="bg-slate-200 font-bold text-slate-900">
                  <td colSpan={3} className="p-2.5 border border-slate-300 text-right uppercase">TOTAL KEWAJIBAN &amp; EKUITAS (PASSIVA)</td>
                  <td className="p-2.5 border border-slate-300 text-right font-mono font-bold text-indigo-950">{formatRupiah(totalLiabilitiesAndEquity)}</td>
                </tr>
              </tbody>
            </table>

            {/* Balance verification banner */}
            <div className="p-2.5 text-center font-bold text-xs" style={{
              backgroundColor: isBalanced ? '#ecfdf5' : '#fef2f2',
              color: isBalanced ? '#065f46' : '#991b1b',
            }}>
              {isBalanced
                ? '✓ STATUS POSISI KEUANGAN: SEIMBANG / BALANCE (Total Aset = Total Kewajiban + Total Ekuitas)'
                : `⚠ STATUS POSISI KEUANGAN: TIDAK BALANCE (Selisih: ${formatRupiah(Math.abs(totalAssets - totalLiabilitiesAndEquity))})`}
            </div>
          </div>
        );
      })()}

      {/* BLOK TANDA TANGAN RESMI */}
      {includeSignatures && (
        <div className="mt-12 pt-6 border-t border-slate-300 break-inside-avoid">
          <div className="grid grid-cols-3 gap-6 text-center text-xs">
            <div>
              <p className="text-slate-600 font-medium mb-16">Disiapkan Oleh,</p>
              <div className="border-b border-slate-800 w-3/4 mx-auto mb-1" />
              <p className="font-bold text-slate-900">( Staff Akuntansi )</p>
            </div>
            <div>
              <p className="text-slate-600 font-medium mb-16">Diperiksa Oleh,</p>
              <div className="border-b border-slate-800 w-3/4 mx-auto mb-1" />
              <p className="font-bold text-slate-900">( Supervisor / Auditor )</p>
            </div>
            <div>
              <p className="text-slate-600 font-medium mb-16">Disetujui Oleh,</p>
              <div className="border-b border-slate-800 w-3/4 mx-auto mb-1" />
              <p className="font-bold text-slate-900">( Manajer Keuangan / Direktur )</p>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <div className="mt-8 text-center text-[10px] text-slate-400">
        Dokumen ini dihasilkan secara otomatis oleh Sistem Akuntansi Terpadu pada {todayStr}.
      </div>
    </div>
  );
};
