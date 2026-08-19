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
  Printer,
} from 'lucide-react';
import { Account, Transaction } from '../../types';
import { GeneralLedger } from './GeneralLedger';
import { TrialBalance } from './TrialBalance';
import { IncomeStatement } from './IncomeStatement';
import { EquityStatement } from './EquityStatement';
import { BalanceSheet } from './BalanceSheet';
import { CoaListReport } from './CoaListReport';
import { ReportCommentsSection } from './ReportCommentsSection';
import { ReportPrintModal } from './ReportPrintModal';
import { generateReportPDF } from '../../utils/pdfGenerator';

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
  currentUserEmail?: string | null;
  currentUserName?: string | null;
  databaseId?: string;
}

export const ReportsContainer: React.FC<ReportsContainerProps> = ({
  accounts,
  transactions,
  companyName,
  selectedReportSubTab,
  onReportSubTabChange,
  currentUserEmail,
  currentUserName,
  databaseId,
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
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const reportTabs = [
    {
      id: 'daftar-coa',
      num: '01',
      title: 'Bagan Akun',
      sub: 'COA',
      label: 'Daftar Bagan Akun (COA)',
      fullName: 'Daftar Bagan Akun (COA)',
      icon: FolderTree,
    },
    {
      id: 'buku-besar',
      num: '02',
      title: 'Buku Besar',
      sub: 'GL / General Ledger',
      label: 'Buku Besar (GL)',
      fullName: 'Buku Besar (GL)',
      icon: BookOpen,
    },
    {
      id: 'trial-balance',
      num: '03',
      title: 'Neraca Saldo',
      sub: 'Trial Balance',
      label: 'Neraca Saldo',
      fullName: 'Neraca Saldo (Trial Balance)',
      icon: Scale,
    },
    {
      id: 'laba-rugi',
      num: '04',
      title: 'Laba Rugi',
      sub: 'Komprehensif',
      label: 'Penghasilan Komprehensif (Laba Rugi)',
      fullName: 'Penghasilan Komprehensif (Laba Rugi)',
      icon: TrendingUp,
    },
    {
      id: 'perubahan-modal',
      num: '05',
      title: 'Aset Neto',
      sub: 'Perubahan Modal',
      label: 'Perubahan Aset Neto (Modal)',
      fullName: 'Perubahan Aset Neto (Modal)',
      icon: PieChart,
    },
    {
      id: 'neraca',
      num: '06',
      title: 'Posisi Keuangan',
      sub: 'Neraca',
      label: 'Posisi Keuangan (Neraca)',
      fullName: 'Posisi Keuangan (Neraca)',
      icon: FileSpreadsheet,
    },
  ];

  const handleSavePDF = async () => {
    setIsExportingPDF(true);
    try {
      generateReportPDF({
        activeReport,
        accounts,
        transactions,
        companyName: companyName || 'SISTEM AKUNTANSI PERUSAHAAN',
        startDate,
        endDate,
      });
    } catch (err) {
      console.error('Error exporting PDF:', err);
      alert('Gagal mengunduh PDF secara otomatis. Silakan gunakan tombol "Cetak / Simpan PDF Browser".');
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handlePrintPDF = () => {
    setIsPrintModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Wrap Sub-tabs Navigation (Segi 4 Sama Sisi / Aspect-Square) */}
      <div className="bg-[#c31a62] border border-[#a51552] rounded-xl p-2 sm:p-2.5 text-white print:hidden shadow-md" id="financial-reports-tab-panel">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
          {reportTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeReport === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                id={`tab-report-${tab.id}`}
                onClick={() => setActiveReport(tab.id as ReportSubTab)}
                title={tab.fullName}
                className={`aspect-square flex flex-col items-center justify-center gap-1 p-1.5 sm:p-2 rounded-lg border transition-all duration-200 cursor-pointer relative overflow-hidden group text-center focus:outline-none focus:ring-1 focus:ring-emerald-400 active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-b from-emerald-600 to-emerald-700 border-emerald-400 text-white shadow-md shadow-emerald-950/40 ring-1 ring-emerald-400/50 font-bold scale-[1.02]'
                    : 'bg-slate-900/60 border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-750 hover:border-slate-500 hover:scale-[1.02] shadow-sm'
                }`}
              >
                {/* Status Dot */}
                <div className="absolute top-1.5 right-1.5">
                  {isActive ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse block shadow-sm" />
                  ) : (
                    <span className="w-1 h-1 rounded-full bg-slate-700 block group-hover:bg-slate-500 transition-colors" />
                  )}
                </div>

                {/* Icon Box */}
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-all duration-200 group-hover:scale-105 shadow-inner shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-800/80 text-slate-400 group-hover:text-emerald-400 group-hover:bg-slate-800 border border-slate-700/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                </div>

                {/* Title & Subtitle */}
                <div className="w-full flex flex-col items-center justify-center px-0.5">
                  <span
                    className={`text-[11px] sm:text-xs font-bold leading-tight line-clamp-1 ${
                      isActive ? 'text-white' : 'text-slate-200 group-hover:text-white'
                    }`}
                  >
                    {tab.title}
                  </span>
                  <span
                    className={`text-[9px] sm:text-[10px] font-medium leading-tight line-clamp-1 ${
                      isActive ? 'text-emerald-100/90' : 'text-slate-400 group-hover:text-slate-300'
                    }`}
                  >
                    {tab.sub}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reports Toolbar: Filter Tanggal & Export Action */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-3 sm:p-4 text-white flex flex-wrap items-center justify-between gap-3 print:hidden shadow-sm">
        {/* Global Date Filter for Reports */}
        <div className="flex flex-wrap items-center gap-2">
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
              className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-all shadow-md cursor-pointer"
              title="Unduh Laporan langsung ke file PDF (.pdf)"
              id="btn-save-pdf"
            >
              {isExportingPDF ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isExportingPDF ? 'Mengunduh PDF...' : 'Simpan PDF'}</span>
            </button>

            <button
              onClick={handlePrintPDF}
              className="flex items-center gap-2 px-3.5 py-2 bg-slate-700 hover:bg-slate-600 active:scale-95 text-slate-200 hover:text-white text-xs font-semibold rounded-lg border border-slate-600 transition-all shadow-md cursor-pointer"
              title="Cetak Laporan atau Simpan via Print Dialog Browser"
              id="btn-print-pdf"
            >
              <Printer className="w-4 h-4 text-slate-300" />
              <span>Cetak / Print PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Report Content Printable Area */}
      <div id="report-printable-area" className="space-y-6 print:p-0">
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

        {/* Report Comments & Evaluation Section (Max 140 Chars per comment) */}
        <ReportCommentsSection
          activeReport={activeReport}
          activeReportLabel={reportTabs.find((t) => t.id === activeReport)?.label || 'Laporan'}
          currentUserEmail={currentUserEmail}
          currentUserName={currentUserName}
          databaseId={databaseId}
        />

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

      {/* Interactive Report Print & PDF Preview Modal */}
      <ReportPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        activeReport={activeReport}
        accounts={accounts}
        transactions={transactions}
        companyName={companyName}
        startDate={startDate}
        endDate={endDate}
      />
    </div>
  );
};
