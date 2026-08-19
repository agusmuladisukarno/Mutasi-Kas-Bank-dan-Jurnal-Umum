import React, { useEffect, useRef, useState } from 'react';
import {
  Printer,
  Download,
  ExternalLink,
  X,
  FileText,
  Loader2,
  AlertCircle,
  RotateCw,
  CheckSquare,
  Square,
  BookOpen,
  Eye,
} from 'lucide-react';
import { Account, Transaction } from '../../types';
import { getReportPDFBlob, GeneratePDFOptions } from '../../utils/pdfGenerator';
import { ReportSubTab } from './ReportsContainer';
import { PrintableReportSheet } from './PrintableReportSheet';

interface ReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeReport: ReportSubTab;
  accounts: Account[];
  transactions: Transaction[];
  companyName?: string;
  startDate?: string;
  endDate?: string;
}

export const ReportPrintModal: React.FC<ReportPrintModalProps> = ({
  isOpen,
  onClose,
  activeReport,
  accounts,
  transactions,
  companyName,
  startDate,
  endDate,
}) => {
  const defaultOrientation =
    activeReport === 'buku-besar' || activeReport === 'daftar-coa'
      ? 'landscape'
      : 'portrait';

  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(defaultOrientation);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [includeSignatures, setIncludeSignatures] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'html' | 'pdf'>('html'); // Default 'html' for 100% Chrome compatibility

  const [blobData, setBlobData] = useState<{ url: string; filename: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Sync orientation default when activeReport changes
  useEffect(() => {
    setOrientation(
      activeReport === 'buku-besar' || activeReport === 'daftar-coa'
        ? 'landscape'
        : 'portrait'
    );
  }, [activeReport]);

  const generatePDFBlob = () => {
    setIsGenerating(true);
    setError(null);

    try {
      if (blobData?.url) {
        URL.revokeObjectURL(blobData.url);
      }

      const options: GeneratePDFOptions = {
        activeReport,
        accounts,
        transactions,
        companyName: companyName || 'SISTEM AKUNTANSI PERUSAHAAN',
        startDate,
        endDate,
        orientation,
        selectedAccountId,
        includeSignatures,
      };

      const result = getReportPDFBlob(options);
      setBlobData(result);
    } catch (err: any) {
      console.error('Failed to generate PDF blob:', err);
      setError(err?.message || 'Gagal menyusun berkas PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      generatePDFBlob();
    } else {
      if (blobData?.url) {
        URL.revokeObjectURL(blobData.url);
      }
      setBlobData(null);
    }

    return () => {
      if (blobData?.url) {
        URL.revokeObjectURL(blobData.url);
      }
    };
  }, [isOpen, activeReport, startDate, endDate, companyName, orientation, selectedAccountId, includeSignatures]);

  if (!isOpen) return null;

  // 100% Reliable Print for Google Chrome & All Browsers
  const handlePrint = () => {
    setIsPrinting(true);
    try {
      const sheetElement = document.getElementById('printable-report-sheet');
      if (!sheetElement) {
        window.print();
        setIsPrinting(false);
        return;
      }

      // Create an isolated printable iframe with full styles
      const printIframe = document.createElement('iframe');
      printIframe.style.position = 'fixed';
      printIframe.style.right = '0';
      printIframe.style.bottom = '0';
      printIframe.style.width = '0';
      printIframe.style.height = '0';
      printIframe.style.border = '0';
      printIframe.id = 'chrome-print-iframe';
      document.body.appendChild(printIframe);

      const iframeDoc = printIframe.contentWindow?.document || printIframe.contentDocument;
      if (!iframeDoc) {
        window.print();
        setIsPrinting(false);
        return;
      }

      const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map((node) => node.outerHTML)
        .join('\n');

      const printHtml = `
        <!DOCTYPE html>
        <html lang="id">
        <head>
          <meta charset="utf-8">
          <title>${companyName || 'Laporan Keuangan'} - Cetak</title>
          ${styles}
          <style>
            @page {
              size: A4 ${orientation};
              margin: 10mm;
            }
            body {
              background: #ffffff !important;
              color: #0f172a !important;
              margin: 0 !important;
              padding: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            }
            #printable-report-sheet {
              box-shadow: none !important;
              max-width: 100% !important;
              width: 100% !important;
              min-height: auto !important;
              padding: 0 !important;
              margin: 0 !important;
            }
            table {
              page-break-inside: auto;
            }
            tr {
              page-break-inside: avoid;
              page-break-after: auto;
            }
            .break-inside-avoid {
              page-break-inside: avoid;
            }
          </style>
        </head>
        <body>
          <div style="padding: 10px;">
            ${sheetElement.outerHTML}
          </div>
        </body>
        </html>
      `;

      iframeDoc.open();
      iframeDoc.write(printHtml);
      iframeDoc.close();

      setTimeout(() => {
        try {
          printIframe.contentWindow?.focus();
          printIframe.contentWindow?.print();
        } catch (printErr) {
          console.warn('Iframe print failed, falling back to window.print():', printErr);
          window.print();
        } finally {
          setIsPrinting(false);
          setTimeout(() => {
            try {
              document.body.removeChild(printIframe);
            } catch (e) {
              // ignore
            }
          }, 30000);
        }
      }, 400);
    } catch (err) {
      console.error('Print trigger error, falling back:', err);
      window.print();
      setIsPrinting(false);
    }
  };

  const handleDownload = () => {
    if (!blobData) return;
    const a = document.createElement('a');
    a.href = blobData.url;
    a.download = blobData.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleOpenNewTab = () => {
    const sheetElement = document.getElementById('printable-report-sheet');
    if (!sheetElement) {
      if (blobData?.url) {
        window.open(blobData.url, '_blank');
      }
      return;
    }

    const newWin = window.open('', '_blank');
    if (!newWin) {
      if (blobData?.url) {
        window.open(blobData.url, '_blank');
      }
      return;
    }

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((node) => node.outerHTML)
      .join('\n');

    newWin.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="utf-8">
        <title>${companyName || 'Laporan Keuangan'} - Cetak</title>
        ${styles}
        <style>
          @page {
            size: A4 ${orientation};
            margin: 10mm;
          }
          body {
            background-color: #f1f5f9;
            color: #0f172a;
            margin: 0;
            padding: 20px;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          }
          @media print {
            body {
              background: #ffffff !important;
              padding: 0 !important;
            }
            #printable-report-sheet {
              box-shadow: none !important;
              max-width: 100% !important;
              width: 100% !important;
              padding: 0 !important;
            }
            .no-print {
              display: none !important;
            }
          }
          .toolbar-header {
            max-width: 210mm;
            margin: 0 auto 16px auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #0f172a;
            color: #ffffff;
            padding: 12px 20px;
            border-radius: 8px;
          }
        </style>
      </head>
      <body>
        <div class="toolbar-header no-print">
          <span style="font-weight: bold; font-size: 14px;">Pratinjau Cetak Laporan</span>
          <div>
            <button onclick="window.print()" style="background: #059669; color: white; border: none; padding: 6px 14px; border-radius: 6px; font-weight: bold; cursor: pointer; margin-right: 8px;">Cetak Sekarang</button>
            <button onclick="window.close()" style="background: #475569; color: white; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer;">Tutup</button>
          </div>
        </div>
        <div style="display: flex; justify-content: center;">
          ${sheetElement.outerHTML}
        </div>
      </body>
      </html>
    `);
    newWin.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-6xl h-[94vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header with Title & Action Controls */}
        <div className="px-4 py-3 bg-slate-800/95 border-b border-slate-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                Pusat Cetak &amp; Pratinjau Dokumen Laporan Keuangan
              </h3>
              <p className="text-xs text-slate-400">
                {companyName || 'SISTEM AKUNTANSI PERUSAHAAN'} &bull; Standar Format Dokumen Resmi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={isPrinting}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-md transition-all cursor-pointer"
              title="Cetak Laporan ke Printer atau Simpan PDF via Browser"
            >
              {isPrinting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Printer className="w-4 h-4" />
              )}
              <span>{isPrinting ? 'Membuka Cetak...' : 'Cetak / Print'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenNewTab}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 hover:text-white text-xs font-semibold rounded-lg border border-slate-600 transition-all cursor-pointer"
              title="Buka Dokumen di Tab Baru"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Buka Tab Baru</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isGenerating || !blobData}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 hover:text-white text-xs font-semibold rounded-lg border border-slate-600 transition-all cursor-pointer"
              title="Unduh Berkas .PDF Langsung"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Tutup Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-bar / Customization & Display Mode Controls */}
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-slate-300">
            {/* View Mode Toggle (HTML Sheet vs PDF Plugin) */}
            <div className="flex items-center gap-1.5 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('html')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'html'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Tampilan Lembar A4 HTML Resmi (Kompatibel 100% dengan Google Chrome & Semua Browser)"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lembar Dokumen A4</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pdf')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'pdf'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Pratinjau Menggunakan PDF Viewer Internal Browser"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Pratinjau PDF Plugin</span>
              </button>
            </div>

            {/* Orientation Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Orientasi:
              </span>
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    orientation === 'portrait'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Portrait (Tegak)
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    orientation === 'landscape'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Landscape (Mendatar)
                </button>
              </div>
            </div>

            {/* General Ledger Account Selection */}
            {activeReport === 'buku-besar' && (
              <div className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Filter Akun:
                </span>
                <select
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:border-emerald-500 max-w-[220px]"
                >
                  <option value="all">-- Seluruh Akun Buku Besar --</option>
                  {accounts
                    .sort((a, b) => a.code.localeCompare(b.code))
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {/* Signatures Toggle */}
            <button
              type="button"
              onClick={() => setIncludeSignatures(!includeSignatures)}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer select-none"
            >
              {includeSignatures ? (
                <CheckSquare className="w-4 h-4 text-emerald-400" />
              ) : (
                <Square className="w-4 h-4 text-slate-500" />
              )}
              <span className="text-xs">Tanda Tangan Pejabat</span>
            </button>
          </div>

          <button
            type="button"
            onClick={generatePDFBlob}
            disabled={isGenerating}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer ml-auto"
            title="Muat ulang pratinjau"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {/* Modal Body / Embedded Preview */}
        <div className="flex-1 p-2 sm:p-4 bg-slate-950 flex flex-col items-center justify-start overflow-y-auto relative">
          {viewMode === 'html' ? (
            /* Mode 1: Native HTML Document Sheet - 100% Reliable in Chrome, Safari, Firefox, Edge, Mobile */
            <div className="w-full flex justify-center py-2 animate-in fade-in duration-150">
              <PrintableReportSheet
                activeReport={activeReport}
                accounts={accounts}
                transactions={transactions}
                companyName={companyName}
                startDate={startDate}
                endDate={endDate}
                orientation={orientation}
                selectedAccountId={selectedAccountId}
                includeSignatures={includeSignatures}
              />
            </div>
          ) : (
            /* Mode 2: PDF Viewer plugin */
            <div className="w-full h-full flex flex-col items-center justify-center">
              {isGenerating && (
                <div className="flex flex-col items-center gap-3 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                  <p className="text-sm font-medium">Sedang menyusun layout berkas PDF...</p>
                </div>
              )}

              {error && (
                <div className="p-4 bg-rose-950/50 border border-rose-800 rounded-xl text-center max-w-md space-y-2">
                  <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
                  <p className="text-sm font-bold text-rose-200">Gagal Memuat PDF Plugin</p>
                  <p className="text-xs text-rose-300">{error}</p>
                  <button
                    onClick={() => setViewMode('html')}
                    className="mt-2 px-3 py-1.5 bg-emerald-600 text-white rounded text-xs font-bold"
                  >
                    Beralih ke Lembar Dokumen A4 (HTML)
                  </button>
                </div>
              )}

              {!isGenerating && !error && blobData?.url && (
                <div className="w-full h-full flex flex-col rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shadow-inner">
                  <iframe
                    ref={iframeRef}
                    src={`${blobData.url}#toolbar=1&navpanes=0`}
                    title="Pratinjau PDF Laporan Keuangan"
                    className="w-full h-full bg-slate-800 rounded-lg"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>
              <strong>Kompatibilitas Penuh:</strong> Tampilan Lembar Dokumen A4 aktif secara default dan didukung 100% oleh Google Chrome tanpa tergantung ekstensi atau izin plugin PDF.
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
          >
            Tutup Jendela
          </button>
        </div>
      </div>
    </div>
  );
};
