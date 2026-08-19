import jsPDF from 'jspdf';
import autoTable, { RowInput } from 'jspdf-autotable';
import { Account, Transaction } from '../types';
import {
  formatRupiah,
  calculateAccountBalances,
  getGeneralLedger,
  calculateIncomeStatement,
  calculateEquityStatement,
  calculateBalanceSheet,
} from './accounting';

export type ReportSubTabType =
  | 'daftar-coa'
  | 'buku-besar'
  | 'trial-balance'
  | 'laba-rugi'
  | 'perubahan-modal'
  | 'neraca';

export interface GeneratePDFOptions {
  activeReport: ReportSubTabType;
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

export function buildReportDoc(options: GeneratePDFOptions): jsPDF {
  const {
    activeReport,
    accounts,
    transactions,
    companyName = 'PERUSAHAAN',
    startDate,
    endDate,
    orientation = activeReport === 'buku-besar' || activeReport === 'daftar-coa' ? 'landscape' : 'portrait',
    selectedAccountId,
    includeSignatures = true,
  } = options;

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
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

  // Draw Header / Kop Surat
  const drawHeader = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text(companyName.toUpperCase(), pageWidth / 2, 14, { align: 'center' });

    doc.setFontSize(11);
    doc.setTextColor(5, 150, 105); // emerald-600
    doc.text(reportTitle, pageWidth / 2, 20, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(`${periodSubtitle}   |   Dicetak: ${todayStr}`, pageWidth / 2, 25.5, {
      align: 'center',
    });

    // Double rule / garis kop surat
    doc.setDrawColor(15, 23, 42); // slate-900
    doc.setLineWidth(0.6);
    doc.line(14, 28, pageWidth - 14, 28);
    doc.setDrawColor(148, 163, 184); // slate-400
    doc.setLineWidth(0.2);
    doc.line(14, 29, pageWidth - 14, 29);
  };

  drawHeader();
  let startY = 34;

  // 1. DAFTAR COA
  if (activeReport === 'daftar-coa') {
    const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);
    const sorted = [...accounts].sort((a, b) => a.code.localeCompare(b.code));

    let sumInitial = 0;
    let sumDebit = 0;
    let sumCredit = 0;
    let sumEnding = 0;

    const head = [['No', 'Kode', 'Nama Akun', 'Kategori', 'Normal', 'Saldo Awal (Rp)', 'Debit Mutasi (Rp)', 'Kredit Mutasi (Rp)', 'Saldo Akhir (Rp)']];
    const body: RowInput[] = sorted.map((acc, idx) => {
      const bal = balanceMap.get(acc.id);
      const initB = bal ? bal.initialBalance : acc.initialBalance;
      const debM = bal ? bal.totalDebit : 0;
      const kreM = bal ? bal.totalCredit : 0;
      const endB = bal ? bal.endingBalance : acc.initialBalance;

      if (!acc.isHeader) {
        sumInitial += initB;
        sumDebit += debM;
        sumCredit += kreM;
        sumEnding += endB;
      }

      const displayName = acc.isHeader
        ? `[Induk] ${acc.name}`
        : acc.parentCode
        ? `   ↳ ${acc.name}`
        : acc.name;

      return [
        (idx + 1).toString(),
        acc.code,
        {
          content: displayName,
          styles: acc.isHeader ? { fontStyle: 'bold', textColor: [4, 120, 87] } : {},
        },
        acc.category,
        acc.normalBalance,
        formatRupiah(initB),
        debM > 0 ? formatRupiah(debM) : '-',
        kreM > 0 ? formatRupiah(kreM) : '-',
        {
          content: formatRupiah(endB),
          styles: acc.isHeader ? { fontStyle: 'bold', textColor: [4, 120, 87] } : {},
        },
      ];
    });

    body.push([
      { content: 'TOTAL', colSpan: 5, styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: formatRupiah(sumInitial), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: formatRupiah(sumDebit), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: formatRupiah(sumCredit), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: formatRupiah(sumEnding), styles: { halign: 'right', fontStyle: 'bold', fillColor: [226, 232, 240] } },
    ]);

    autoTable(doc, {
      startY,
      head,
      body,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225], lineWidth: 0.1 },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 20, fontStyle: 'bold' },
        2: { cellWidth: 55 },
        3: { cellWidth: 25 },
        4: { cellWidth: 18, halign: 'center' },
        5: { halign: 'right' },
        6: { halign: 'right' },
        7: { halign: 'right' },
        8: { halign: 'right', fontStyle: 'bold' },
      },
    });
  } 
  // 2. BUKU BESAR
  else if (activeReport === 'buku-besar') {
    const sortedAccounts = [...accounts].sort((a, b) => a.code.localeCompare(b.code));
    
    // If selectedAccountId is specified and not 'all', print single account; otherwise all accounts with transactions
    let accountsToPrint: Account[] = [];
    if (selectedAccountId && selectedAccountId !== 'all') {
      const found = sortedAccounts.find(a => a.id === selectedAccountId);
      if (found) accountsToPrint = [found];
    } else {
      // Print all accounts
      accountsToPrint = sortedAccounts;
    }

    accountsToPrint.forEach((account, accIdx) => {
      const { openingBalance, entries, endingBalance } = getGeneralLedger(
        account,
        transactions,
        startDate,
        endDate,
        accounts
      );

      // Add page break between accounts if printing multiple and not first
      if (accIdx > 0 && (doc as any).lastAutoTable) {
        const nextY = (doc as any).lastAutoTable.finalY + 15;
        if (nextY > pageHeight - 40) {
          doc.addPage();
          drawHeader();
          startY = 34;
        } else {
          startY = nextY;
        }
      }

      // Account Header Banner
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(14, startY, pageWidth - 28, 7.5, 1, 1, 'F');
      
      doc.text(`AKUN: ${account.code} - ${account.name}`, 18, startY + 5.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(
        `Kategori: ${account.category}  |  Saldo Normal: ${account.normalBalance}  |  Saldo Awal: ${formatRupiah(openingBalance)}`,
        pageWidth - 18,
        startY + 5.2,
        { align: 'right' }
      );

      startY += 10;

      const head = [['Tanggal', 'No. Bukti', 'Keterangan Transaksi / Rincian', 'Debit (Rp)', 'Kredit (Rp)', 'Saldo Berjalan (Rp)']];
      const body: RowInput[] = [
        [
          '-',
          '-',
          { content: 'Saldo Awal Periode', styles: { fontStyle: 'italic', textColor: [100, 116, 139] } },
          '-',
          '-',
          { content: formatRupiah(openingBalance), styles: { fontStyle: 'bold', halign: 'right' } },
        ],
      ];

      entries.forEach((e) => {
        body.push([
          formatDateIndo(e.date),
          e.transactionNo || '-',
          e.description,
          e.debit > 0 ? formatRupiah(e.debit) : '-',
          e.credit > 0 ? formatRupiah(e.credit) : '-',
          formatRupiah(e.runningBalance),
        ]);
      });

      body.push([
        { content: 'SALDO AKHIR', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
        { content: '-', styles: { halign: 'center', fillColor: [241, 245, 249] } },
        { content: '-', styles: { halign: 'center', fillColor: [241, 245, 249] } },
        { content: formatRupiah(endingBalance), styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] } },
      ]);

      autoTable(doc, {
        startY,
        head,
        body,
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225], lineWidth: 0.1 },
        columnStyles: {
          0: { cellWidth: 26 },
          1: { cellWidth: 28 },
          2: { cellWidth: orientation === 'landscape' ? 110 : 60 },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right', fontStyle: 'bold' },
        },
      });
    });
  } 
  // 3. TRIAL BALANCE
  else if (activeReport === 'trial-balance') {
    const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);
    const sortedAccounts = [...accounts].sort((a, b) => a.code.localeCompare(b.code));

    let totalDebit = 0;
    let totalCredit = 0;

    const head = [['No', 'Kode', 'Nama Akun', 'Kategori', 'Normal', 'Debit (Rp)', 'Kredit (Rp)']];
    const body: RowInput[] = sortedAccounts.map((acc, idx) => {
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

      if (!acc.isHeader) {
        totalDebit += debitAmount;
        totalCredit += creditAmount;
      }

      const displayName = acc.isHeader
        ? `[Induk] ${acc.name}`
        : acc.parentCode
        ? `   ↳ ${acc.name}`
        : acc.name;

      return [
        (idx + 1).toString(),
        acc.code,
        {
          content: displayName,
          styles: acc.isHeader ? { fontStyle: 'bold', textColor: [4, 120, 87] } : {},
        },
        acc.category,
        acc.normalBalance,
        {
          content: debitAmount > 0 ? formatRupiah(debitAmount) : '-',
          styles: acc.isHeader ? { fontStyle: 'bold', textColor: [4, 120, 87] } : {},
        },
        {
          content: creditAmount > 0 ? formatRupiah(creditAmount) : '-',
          styles: acc.isHeader ? { fontStyle: 'bold', textColor: [4, 120, 87] } : {},
        },
      ];
    });

    const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

    body.push([
      { content: 'TOTAL NERACA SALDO', colSpan: 5, styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: formatRupiah(totalDebit), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: formatRupiah(totalCredit), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    ]);

    body.push([
      {
        content: isBalanced
          ? 'STATUS: SEIMBANG / BALANCE (Debit = Kredit)'
          : `STATUS: TIDAK SEIMBANG (Selisih: ${formatRupiah(Math.abs(totalDebit - totalCredit))})`,
        colSpan: 7,
        styles: {
          halign: 'center',
          fontStyle: 'bold',
          fillColor: isBalanced ? [209, 250, 229] : [254, 226, 226],
          textColor: isBalanced ? [4, 120, 87] : [185, 28, 28],
        },
      },
    ]);

    autoTable(doc, {
      startY,
      head,
      body,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      styles: { fontSize: 8, cellPadding: 2.2, lineColor: [203, 213, 225], lineWidth: 0.1 },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 22, fontStyle: 'bold' },
        2: { cellWidth: orientation === 'landscape' ? 100 : 65 },
        3: { cellWidth: 28 },
        4: { cellWidth: 18, halign: 'center' },
        5: { halign: 'right' },
        6: { halign: 'right' },
      },
    });
  } 
  // 4. LABA RUGI
  else if (activeReport === 'laba-rugi') {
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

    const head = [['Keterangan / Struktur Norma PSAK', 'Kode', 'Subtotal (Rp)', 'Total (Rp)']];
    const body: RowInput[] = [];

    // Helper for rendering account row in Laba Rugi
    const renderAccountRow = (item: { account: Account; amount: number; isHeader?: boolean }) => {
      const isHeader = !!item.account.isHeader;
      const isChild = !!item.account.parentCode;
      const label = isHeader
        ? `[Induk] ${item.account.name}`
        : isChild
        ? `   ↳ ${item.account.name}`
        : `   ${item.account.name}`;

      return [
        {
          content: label,
          styles: isHeader ? { fontStyle: 'bold', textColor: [15, 23, 42], fillColor: [248, 250, 252] } : {},
        },
        {
          content: item.account.code,
          styles: isHeader ? { fontStyle: 'bold', fillColor: [248, 250, 252] } : {},
        },
        {
          content: formatRupiah(item.amount),
          styles: isHeader ? { fontStyle: 'bold', halign: 'right', fillColor: [248, 250, 252] } : { halign: 'right' },
        },
        {
          content: '',
          styles: isHeader ? { fillColor: [248, 250, 252] } : {},
        },
      ];
    };

    // 1. Pendapatan Operasional
    body.push([
      { content: '1. PENDAPATAN USAHA / OPERASIONAL', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (operatingRevenueAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada akun pendapatan operasional)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      operatingRevenueAccounts.forEach((item) => {
        body.push(renderAccountRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL PENDAPATAN OPERASIONAL', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalOperatingRevenue), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // 2. HPP
    body.push([
      { content: '2. HARGA POKOK PENJUALAN (HPP)', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (cogsAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada akun HPP)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      cogsAccounts.forEach((item) => {
        body.push(renderAccountRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL HARGA POKOK PENJUALAN', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalCogs), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // Laba Kotor
    body.push([
      { content: grossProfit >= 0 ? 'LABA KOTOR (GROSS PROFIT)' : 'RUGI KOTOR', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] } },
      { content: formatRupiah(grossProfit), styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] } },
    ]);

    // 3. Beban Operasional
    body.push([
      { content: '3. BEBAN OPERASIONAL / USAHA', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (operatingExpenseAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada akun beban operasional)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      operatingExpenseAccounts.forEach((item) => {
        body.push(renderAccountRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL BEBAN OPERASIONAL', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalOperatingExpense), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // Laba Operasional
    body.push([
      { content: operatingProfit >= 0 ? 'LABA OPERASIONAL / USAHA' : 'RUGI OPERASIONAL / USAHA', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] } },
      { content: formatRupiah(operatingProfit), styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] } },
    ]);

    // 4. Pendapatan Lain-lain
    body.push([
      { content: '4. PENDAPATAN LAIN-LAIN (NON-OPERASIONAL)', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (otherRevenueAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada pendapatan lain-lain)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      otherRevenueAccounts.forEach((item) => {
        body.push(renderAccountRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL PENDAPATAN LAIN-LAIN', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalOtherRevenue), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // 5. Beban Lain-lain
    body.push([
      { content: '5. BEBAN LAIN-LAIN (NON-OPERASIONAL)', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (otherExpenseAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada beban lain-lain)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      otherExpenseAccounts.forEach((item) => {
        body.push(renderAccountRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL BEBAN LAIN-LAIN', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalOtherExpense), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // Total Netto Lain-lain
    body.push([
      { content: 'TOTAL PENDAPATAN & BEBAN LAIN-LAIN (NETTO)', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
      { content: formatRupiah(netOtherIncomeExpense), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // Laba / Rugi Bersih
    body.push([
      {
        content: netProfit >= 0 ? 'LABA BERSIH TAHUN/PERIODE BERJALAN' : 'RUGI BERSIH TAHUN/PERIODE BERJALAN',
        colSpan: 3,
        styles: {
          fontStyle: 'bold',
          halign: 'right',
          fillColor: netProfit >= 0 ? [209, 250, 229] : [254, 226, 226],
          textColor: netProfit >= 0 ? [4, 120, 87] : [185, 28, 28],
        },
      },
      {
        content: formatRupiah(netProfit),
        styles: {
          fontStyle: 'bold',
          halign: 'right',
          fillColor: netProfit >= 0 ? [209, 250, 229] : [254, 226, 226],
          textColor: netProfit >= 0 ? [4, 120, 87] : [185, 28, 28],
        },
      },
    ]);

    autoTable(doc, {
      startY,
      head,
      body,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 2.8, lineColor: [203, 213, 225], lineWidth: 0.1 },
      columnStyles: {
        0: { cellWidth: 90 },
        1: { cellWidth: 25, halign: 'center' },
        2: { halign: 'right' },
        3: { halign: 'right' },
      },
    });
  } 
  // 5. PERUBAHAN MODAL
  else if (activeReport === 'perubahan-modal') {
    const {
      initialCapital,
      capitalInsertions,
      netProfit,
      totalPrive,
      endingCapital,
    } = calculateEquityStatement(accounts, transactions, startDate, endDate);

    const head = [['Komponen Perubahan Modal / Ekuitas', 'Keterangan', 'Jumlah (Rp)']];
    const body: RowInput[] = [
      ['Modal Awal Pemilik', 'Saldo awal ekuitas pemilik', formatRupiah(initialCapital)],
      ['Setoran Modal Tambahan Periode Ini (+)', 'Investasi / tambahan modal pemilik', formatRupiah(capitalInsertions)],
      [
        netProfit >= 0 ? 'Laba Bersih Periode Berjalan (+)' : 'Rugi Bersih Periode Berjalan (-)',
        'Hasil laba/rugi operasional periode ini',
        formatRupiah(netProfit),
      ],
      ['Penarikan / Prive Pemilik (-)', 'Penarikan dana pribadi pemilik', formatRupiah(totalPrive)],
      [
        { content: 'MODAL AKHIR PEMILIK', colSpan: 2, styles: { fontStyle: 'bold', fillColor: [209, 250, 229], textColor: [4, 120, 87] } },
        { content: formatRupiah(endingCapital), styles: { fontStyle: 'bold', halign: 'right', fillColor: [209, 250, 229], textColor: [4, 120, 87] } },
      ],
    ];

    autoTable(doc, {
      startY,
      head,
      body,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 3, lineColor: [203, 213, 225], lineWidth: 0.1 },
      columnStyles: {
        0: { cellWidth: 80, fontStyle: 'bold' },
        1: { cellWidth: 55 },
        2: { halign: 'right' },
      },
    });
  } 
  // 6. NERACA
  else if (activeReport === 'neraca') {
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

    const head = [['Keterangan / Pos Neraca (Norma PSAK)', 'Kode Akun', 'Subtotal (Rp)', 'Total (Rp)']];
    const body: RowInput[] = [];

    // Helper for rendering account row in Neraca
    const renderNeracaRow = (item: { account: Account; amount: number; isHeader?: boolean; isNonNormal?: boolean }) => {
      const isHeader = !!item.account.isHeader;
      const isChild = !!item.account.parentCode;
      const label = isHeader
        ? `[Induk] ${item.account.name}`
        : isChild
        ? `   ↳ ${item.account.name}`
        : `   ${item.account.name}`;

      return [
        {
          content: label,
          styles: isHeader ? { fontStyle: 'bold', textColor: [15, 23, 42], fillColor: [248, 250, 252] } : {},
        },
        {
          content: item.account.code,
          styles: isHeader ? { fontStyle: 'bold', fillColor: [248, 250, 252] } : {},
        },
        {
          content: formatRupiah(item.amount),
          styles: isHeader ? { fontStyle: 'bold', halign: 'right', fillColor: [248, 250, 252] } : { halign: 'right' },
        },
        {
          content: '',
          styles: isHeader ? { fillColor: [248, 250, 252] } : {},
        },
      ];
    };

    // 1. ASET LANCAR
    body.push([
      { content: '1. ASET LANCAR', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (currentAssetAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada akun aset lancar)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      currentAssetAccounts.forEach((item) => {
        body.push(renderNeracaRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL ASET LANCAR', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalCurrentAssets), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // 2. ASET TETAP & TIDAK LANCAR
    body.push([
      { content: '2. ASET TETAP & TIDAK LANCAR', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (fixedAssetAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada akun aset tetap)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      fixedAssetAccounts.forEach((item) => {
        body.push(renderNeracaRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL ASET TETAP & TIDAK LANCAR', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalFixedAssets), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // TOTAL ASET
    body.push([
      { content: 'TOTAL ASET (AKTIVA)', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] } },
      { content: formatRupiah(totalAssets), styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] } },
    ]);

    // 3. UTANG LANCAR
    body.push([
      { content: '3. UTANG LANCAR (KEWAJIBAN JANGKA PENDEK)', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (currentLiabilityAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada utang lancar)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      currentLiabilityAccounts.forEach((item) => {
        body.push(renderNeracaRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL UTANG LANCAR', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalCurrentLiabilities), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // 4. UTANG JANGKA PANJANG
    body.push([
      { content: '4. UTANG JANGKA PANJANG', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    if (longTermLiabilityAccounts.length === 0) {
      body.push([{ content: '  (Tidak ada utang jangka panjang)', colSpan: 4, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }]);
    } else {
      longTermLiabilityAccounts.forEach((item) => {
        body.push(renderNeracaRow(item) as any);
      });
    }
    body.push([
      { content: 'TOTAL UTANG JANGKA PANJANG', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(totalLongTermLiabilities), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // TOTAL KEWAJIBAN
    body.push([
      { content: 'TOTAL KEWAJIBAN (UTANG)', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
      { content: formatRupiah(totalLiabilities), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // 5. EKUITAS
    body.push([
      { content: '5. EKUITAS / MODAL', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [15, 23, 42] } },
    ]);
    equityAccounts.forEach((item) => {
      body.push(renderNeracaRow(item) as any);
    });
    body.push([`   Laba / (Rugi) Berjalan Periode Ini`, '-', formatRupiah(netProfit), '']);
    body.push([
      { content: 'TOTAL EKUITAS (MODAL AKHIR)', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(endingEquity), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } },
    ]);

    // TOTAL KEWAJIBAN & EKUITAS
    const isBalanced = Math.abs(totalAssets - totalLiabilitiesAndEquity) < 1;
    body.push([
      {
        content: 'TOTAL KEWAJIBAN & EKUITAS (PASSIVA)',
        colSpan: 3,
        styles: { fontStyle: 'bold', halign: 'right', fillColor: [209, 250, 229] },
      },
      {
        content: formatRupiah(totalLiabilitiesAndEquity),
        styles: { fontStyle: 'bold', halign: 'right', fillColor: [209, 250, 229] },
      },
    ]);

    body.push([
      {
        content: isBalanced
          ? 'STATUS NERACA: SEIMBANG / BALANCE (Total Aset = Total Kewajiban + Ekuitas)'
          : `STATUS NERACA: SELISIH / TIDAK BALANCE (${formatRupiah(Math.abs(totalAssets - totalLiabilitiesAndEquity))})`,
        colSpan: 4,
        styles: {
          halign: 'center',
          fontStyle: 'bold',
          fillColor: isBalanced ? [209, 250, 229] : [254, 226, 226],
          textColor: isBalanced ? [4, 120, 87] : [185, 28, 28],
        },
      },
    ]);

    autoTable(doc, {
      startY,
      head,
      body,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 2.5, lineColor: [203, 213, 225], lineWidth: 0.1 },
      columnStyles: {
        0: { cellWidth: 90 },
        1: { cellWidth: 25, halign: 'center' },
        2: { halign: 'right' },
        3: { halign: 'right' },
      },
    });
  }

  // Official Signature Block
  if (includeSignatures) {
    let finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 12 : 200;

    // If signature block overflows current page, create new page
    if (finalY + 35 > pageHeight - 15) {
      doc.addPage();
      drawHeader();
      finalY = 40;
    }

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);

    const sigColWidth = (pageWidth - 28) / 3;
    const ySign = finalY + 4;
    const yLine = finalY + 24;
    const yTitle = finalY + 29;

    // Signer 1: Disiapkan
    doc.text('Disiapkan Oleh,', 14 + sigColWidth * 0.5, ySign, { align: 'center' });
    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(0.4);
    doc.line(14 + sigColWidth * 0.15, yLine, 14 + sigColWidth * 0.85, yLine);
    doc.setFont('helvetica', 'bold');
    doc.text('( Staff Akuntansi / Pembukuan )', 14 + sigColWidth * 0.5, yTitle, { align: 'center' });

    // Signer 2: Diperiksa
    doc.setFont('helvetica', 'normal');
    doc.text('Diperiksa Oleh,', 14 + sigColWidth * 1.5, ySign, { align: 'center' });
    doc.line(14 + sigColWidth * 1.15, yLine, 14 + sigColWidth * 1.85, yLine);
    doc.setFont('helvetica', 'bold');
    doc.text('( Supervisor / Auditor Internal )', 14 + sigColWidth * 1.5, yTitle, { align: 'center' });

    // Signer 3: Disetujui
    doc.setFont('helvetica', 'normal');
    doc.text('Disetujui Oleh,', 14 + sigColWidth * 2.5, ySign, { align: 'center' });
    doc.line(14 + sigColWidth * 2.15, yLine, 14 + sigColWidth * 2.85, yLine);
    doc.setFont('helvetica', 'bold');
    doc.text('( Manajer Keuangan / Direktur )', 14 + sigColWidth * 2.5, yTitle, { align: 'center' });
  }

  // Add Page Numbers at the footer of each page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(
      `Dokumen Resmi Sistem Akuntansi  •  Halaman ${i} dari ${pageCount}`,
      pageWidth / 2,
      pageHeight - 6,
      { align: 'center' }
    );
  }

  return doc;
}

export function getReportPDFBlob(options: GeneratePDFOptions): { blob: Blob; url: string; filename: string } {
  const doc = buildReportDoc(options);
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const filename = `Laporan_${options.activeReport}_${new Date().toISOString().slice(0, 10)}.pdf`;
  return { blob, url, filename };
}

export function generateReportPDF(options: GeneratePDFOptions): void {
  const doc = buildReportDoc(options);
  const filename = `Laporan_${options.activeReport}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}

export function printReportPDF(options: GeneratePDFOptions): Promise<void> {
  return new Promise((resolve) => {
    try {
      const doc = buildReportDoc(options);
      doc.autoPrint();

      const blob = doc.output('blob');
      const blobUrl = URL.createObjectURL(blob);

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.src = blobUrl;

      document.body.appendChild(iframe);

      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          resolve();
        } catch (printErr) {
          console.warn('Iframe print fallback to window.print():', printErr);
          window.print();
          resolve();
        } finally {
          setTimeout(() => {
            try {
              document.body.removeChild(iframe);
              URL.revokeObjectURL(blobUrl);
            } catch (cleanupErr) {
              // ignore
            }
          }, 60000);
        }
      };

      iframe.onerror = () => {
        window.print();
        resolve();
      };
    } catch (err) {
      console.error('printReportPDF error, falling back to window.print():', err);
      window.print();
      resolve();
    }
  });
}
