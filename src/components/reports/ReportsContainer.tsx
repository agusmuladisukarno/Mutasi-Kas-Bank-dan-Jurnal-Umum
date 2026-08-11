import React, { useState } from 'react';
import {
  FileSpreadsheet,
  BookOpen,
  Scale,
  TrendingUp,
  PieChart,
  Calendar,
  Download,
  Loader2,
  FolderTree,
} from 'lucide-react';
// @ts-ignore
import html2pdf from 'html2pdf.js';
import { Account, Transaction } from '../../types';
import { GeneralLedger } from './GeneralLedger';
import { TrialBalance } from './TrialBalance';
import { IncomeStatement } from './IncomeStatement';
import { EquityStatement } from './EquityStatement';
import { BalanceSheet } from './BalanceSheet';
import { CoaListReport } from './CoaListReport';

export type ReportSubTab =
  | 'daftar-coa'
  | 'buku-besar'
  | 'trial-balance'
  | 'laba-rugi'
  | 'perubahan-modal'
  | 'neraca';

interface ReportsContainerProps {
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  selectedReportSubTab?: ReportSubTab;
  onReportSubTabChange?: (tab: ReportSubTab) => void;
}

export const ReportsContainer: React.FC<ReportsContainerProps> = ({
  accounts,
  transactions,
  companyName,
  selectedReportSubTab,
  onReportSubTabChange,
}) => {
  const [internalActiveReport, setInternalActiveReport] = useState<ReportSubTab>('daftar-coa');

  const activeReport = selectedReportSubTab || internalActiveReport;

  const setActiveReport = (tab: ReportSubTab) => {
    setInternalActiveReport(tab);
    if (onReportSubTabChange) {
      onReportSubTabChange(tab);
    }
  };

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  const reportTabs = [
    { id: 'daftar-coa', label: '1. Daftar Bagan Akun (COA)', icon: FolderTree },
    { id: 'buku-besar', label: '2. Buku Besar (GL)', icon: BookOpen },
    { id: 'trial-balance', label: '3. Neraca Saldo', icon: Scale },
    { id: 'laba-rugi', label: '4. Laba Rugi', icon: TrendingUp },
    { id: 'perubahan-modal', label: '5. Perubahan Modal', icon: PieChart },
    { id: 'neraca', label: '6. Neraca Keuangan', icon: FileSpreadsheet },
  ];

  const getReportTitle = () => {
    switch (activeReport) {
      case 'daftar-coa':
        return 'LAPORAN DAFTAR CHART OF ACCOUNTS (BAGAN AKUN)';
      case 'buku-besar':
        return 'LAPORAN BUKU BESAR (GENERAL LEDGER)';
      case 'trial-balance':
        return 'LAPORAN NERACA SALDO (TRIAL BALANCE)';
      case 'laba-rugi':
        return 'LAPORAN LABA RUGI';
      case 'perubahan-modal':
        return 'LAPORAN PERUBAHAN MODAL';
      case 'neraca':
        return 'LAPORAN NERACA KEUANGAN';
      default:
        return 'LAPORAN KEUANGAN';
    }
  };

  const formatDateIndo = (dateStr?: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const year = parts[0];
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    const months = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember',
    ];
    return `${day} ${months[month - 1]} ${year}`;
  };

  const getPeriodSubtitle = () => {
    if (activeReport === 'neraca') {
      return `Per Tanggal: ${endDate ? formatDateIndo(endDate) : 'Saat Ini'}`;
    }
    if (startDate && endDate) {
      return `Periode: ${formatDateIndo(startDate)} s/d ${formatDateIndo(endDate)}`;
    }
    if (startDate) {
      return `Periode: Mulai ${formatDateIndo(startDate)}`;
    }
    if (endDate) {
      return `Periode: Sampai Tanggal ${formatDateIndo(endDate)}`;
    }
    return 'Periode: Seluruh Data / Akumulasi';
  };

  const handleSavePDF = async () => {
    const element = document.getElementById('report-printable-area');
    if (!element) return;

    setIsExportingPDF(true);

    try {
      const opt = {
        margin: [10, 10, 12, 10] as [number, number, number, number],
        filename: `Laporan_${activeReport}_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          logging: false,
          onclone: (clonedDoc: Document) => {
            // Sanitize oklch, oklab, and modern color functions across all style tags to prevent html2canvas parsing errors
            const sanitizeCss = (cssText: string): string => {
              if (!cssText) return cssText;
              let sanitized = cssText.replace(/\b(oklch|oklab)\s*\(([^)]+)\)/gi, (match, type, content) => {
                try {
                  const parts = content.split('/').map((s: string) => s.trim());
                  const alpha = parts[1] ? parseFloat(parts[1]) : 1;
                  const lch = parts[0].trim().split(/\s+/).map((v: string) => parseFloat(v));
                  if (lch.length >= 1 && !isNaN(lch[0])) {
                    let l = lch[0];
                    if (content.includes('%') && l > 1) l = l / 100;
                    const val = Math.min(255, Math.max(0, Math.round(l * 255)));
                    return alpha < 1 ? `rgba(${val}, ${val}, ${val}, ${alpha})` : `rgb(${val}, ${val}, ${val})`;
                  }
                } catch {
                  // fallback
                }
                return 'rgb(30, 41, 59)';
              });
              sanitized = sanitized.replace(/color-mix\([^)]+\)/gi, 'rgb(30, 41, 59)');
              return sanitized;
            };

            const styles = clonedDoc.querySelectorAll('style');
            styles.forEach((style) => {
              if (style.innerHTML) {
                style.innerHTML = sanitizeCss(style.innerHTML);
              }
            });

            // Sanitize all elements' inline style attributes
            const allEls = clonedDoc.querySelectorAll('*');
            allEls.forEach((el) => {
              const htmlEl = el as HTMLElement;
              if (htmlEl.style && htmlEl.style.cssText) {
                htmlEl.style.cssText = sanitizeCss(htmlEl.style.cssText);
              }
            });
          },
        },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
      };

      await html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error('Error exporting PDF:', err);
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Container Header */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
            Laporan Keuangan & Akuntansi
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Gunakan filter tanggal untuk menyesuaikan periode laporan keuangan
          </p>
        </div>

        {/* Global Date Filter for Reports */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {activeReport === 'neraca' ? (
            /* Neraca: Only End Date / As-of Date ("Per Tanggal") */
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white shadow-inner">
              <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-slate-300 font-medium whitespace-nowrap">Per Tanggal:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-800 text-white border border-slate-700 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-emerald-500 font-mono font-bold cursor-pointer"
                style={{ colorScheme: 'dark' }}
              />
            </div>
          ) : (
            /* Other Reports: Start Date & End Date */
            <div className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white shadow-inner">
              <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-slate-300 font-medium whitespace-nowrap">Dari:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-800 text-white border border-slate-700 rounded px-2 py-1 text-xs focus:outline-none focus:border-emerald-500 font-mono font-bold cursor-pointer"
                style={{ colorScheme: 'dark' }}
              />
              <span className="text-slate-400 font-medium">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-800 text-white border border-slate-700 rounded px-2 py-1 text-xs focus:outline-none focus:border-emerald-500 font-mono font-bold cursor-pointer"
                style={{ colorScheme: 'dark' }}
              />
            </div>
          )}

          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-xs text-slate-400 hover:text-white hover:bg-slate-700/60 rounded px-2.5 py-1.5 border border-slate-700 transition-all cursor-pointer"
              title="Reset Filter Tanggal"
            >
              Reset Filter
            </button>
          )}

          {/* Export Action */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleSavePDF}
              disabled={isExportingPDF}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-all shadow-md cursor-pointer"
              title="Simpan Laporan langsung sebagai File PDF"
              id="btn-save-pdf"
            >
              {isExportingPDF ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isExportingPDF ? 'Mengunduh PDF...' : 'Simpan PDF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-tabs Navigation */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2 text-white overflow-x-auto scrollbar-none print:hidden">
        <div className="flex gap-1.5 min-w-max">
          {reportTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeReport === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveReport(tab.id as ReportSubTab)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Report Content Printable Area */}
      <div id="report-printable-area" className="space-y-6 print:p-0">
        {/* Official Print Kop (Visible in print / PDF output) */}
        <div className="hidden print:block mb-6 text-center border-b pb-4 border-slate-300">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-slate-900">
            {companyName || 'SISTEM AKUNTANSI & KAS PERUSAHAAN'}
          </h1>
          <h2 className="text-base font-bold text-slate-800 mt-1">{getReportTitle()}</h2>
          <p className="text-xs text-slate-600 mt-1">
            {getPeriodSubtitle()} | Tanggal Cetak:{' '}
            {new Date().toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        {activeReport === 'daftar-coa' && (
          <CoaListReport
            accounts={accounts}
            transactions={transactions}
            companyName={companyName}
            startDate={startDate}
            endDate={endDate}
          />
        )}

        {activeReport === 'buku-besar' && (
          <GeneralLedger
            accounts={accounts}
            transactions={transactions}
            companyName={companyName}
            startDate={startDate}
            endDate={endDate}
          />
        )}

        {activeReport === 'trial-balance' && (
          <TrialBalance
            accounts={accounts}
            transactions={transactions}
            companyName={companyName}
            startDate={startDate}
            endDate={endDate}
          />
        )}

        {activeReport === 'laba-rugi' && (
          <IncomeStatement
            accounts={accounts}
            transactions={transactions}
            companyName={companyName}
            startDate={startDate}
            endDate={endDate}
          />
        )}

        {activeReport === 'perubahan-modal' && (
          <EquityStatement
            accounts={accounts}
            transactions={transactions}
            companyName={companyName}
            startDate={startDate}
            endDate={endDate}
          />
        )}

        {activeReport === 'neraca' && (
          <BalanceSheet
            accounts={accounts}
            transactions={transactions}
            companyName={companyName}
            asOfDate={endDate}
          />
        )}

        {/* Official Signature Footer (Visible in print / PDF output) */}
        <div className="hidden print:block mt-12 pt-6 border-t border-slate-300">
          <div className="grid grid-cols-2 text-center text-xs text-slate-800">
            <div>
              <p className="font-semibold mb-12">Disiapkan Oleh,</p>
              <p className="font-bold border-b border-slate-800 w-48 mx-auto pb-1">
                ( Staff Akuntansi )
              </p>
            </div>
            <div>
              <p className="font-semibold mb-12">Disetujui Oleh,</p>
              <p className="font-bold border-b border-slate-800 w-48 mx-auto pb-1">
                ( Manajer Keuangan )
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
