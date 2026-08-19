import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  ArrowRight,
  Filter,
  Search,
  Check,
  AlertCircle,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { Account } from '../types';
import {
  ParsedCOAItem,
  parseCOAFile,
  downloadCOAExcelFile,
  downloadBlankCOATemplate,
  downloadCOACSVTemplate,
} from '../utils/coaExcelHelper';
import { INITIAL_ACCOUNTS } from '../data/initialData';
import { sanitizeAccountCode } from '../utils/storage';

interface ImportCOAModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingAccounts: Account[];
  onImportSuccess: (importedAccounts: Account[], mode: 'MERGE_UPDATE' | 'MERGE_SKIP' | 'REPLACE_ALL') => void;
  onOpenGuide: () => void;
}

export const ImportCOAModal: React.FC<ImportCOAModalProps> = ({
  isOpen,
  onClose,
  existingAccounts,
  onImportSuccess,
  onOpenGuide,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedCOAItem[]>([]);
  const [summary, setSummary] = useState<{ validCount: number; warningCount: number; errorCount: number }>({
    validCount: 0,
    warningCount: 0,
    errorCount: 0,
  });
  const [importMode, setImportMode] = useState<'MERGE_UPDATE' | 'MERGE_SKIP' | 'REPLACE_ALL'>('MERGE_UPDATE');
  const [filterTab, setFilterTab] = useState<'ALL' | 'VALID' | 'WARNING' | 'ERROR'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileProcess = async (selectedFile: File) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setLoading(true);
    setParseError(null);

    try {
      const result = await parseCOAFile(selectedFile, existingAccounts);
      setParsedData(result.items);
      setSummary({
        validCount: result.validCount,
        warningCount: result.warningCount,
        errorCount: result.errorCount,
      });
    } catch (err: any) {
      console.error('Error parsing COA file:', err);
      setParseError(err?.message || 'Gagal membaca file Excel. Pastikan format file sesuai template.');
      setParsedData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handleReset = () => {
    setFile(null);
    setParsedData([]);
    setParseError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const filteredItems = parsedData.filter((item) => {
    if (filterTab === 'VALID' && item.validationStatus !== 'VALID') return false;
    if (filterTab === 'WARNING' && item.validationStatus !== 'WARNING') return false;
    if (filterTab === 'ERROR' && item.validationStatus !== 'ERROR') return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        (item.parentCode || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExecuteImport = () => {
    const validOrWarningItems = parsedData.filter((i) => i.validationStatus !== 'ERROR');
    if (validOrWarningItems.length === 0) {
      alert('Tidak ada akun valid yang dapat diimpor.');
      return;
    }

    const convertedAccounts: Account[] = validOrWarningItems.map((item, idx) => {
      // Find matching existing account ID if updating
      const existing = existingAccounts.find((a) => sanitizeAccountCode(a.code).toLowerCase() === item.code.toLowerCase());
      return {
        id: existing?.id || `acc-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        code: item.code,
        name: item.name,
        parentCode: item.parentCode,
        category: item.category,
        subcategory: item.subcategory,
        accountType: item.accountType,
        normalBalance: item.normalBalance,
        isCashBank: item.isCashBank,
        currency: item.currency || 'IDR',
        isHeader: item.isHeader,
        initialBalance: item.initialBalance || 0,
        description: item.description,
        isActive: true,
      };
    });

    onImportSuccess(convertedAccounts, importMode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        id="coa-import-modal-card"
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-600 to-teal-700 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
              <Upload className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Import Akun COA dari File Excel / CSV</h2>
              <p className="text-xs text-emerald-100">
                Unggah daftar bagan akun (Chart of Accounts) dalam format .xlsx, .xls, atau .csv
              </p>
            </div>
          </div>
          <button
            id="close-coa-import-btn"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action / Download Help Bar */}
        <div className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              id="guide-coa-modal-btn"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Lihat Panduan & Format Template
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">Download:</span>
            <button
              id="download-coa-template-full-btn2"
              onClick={() => downloadCOAExcelFile(INITIAL_ACCOUNTS, 'Template_COA_Nirlaba_Lengkap.xlsx')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Template Excel Nirlaba (.xlsx)
            </button>
            <button
              id="download-coa-template-blank-btn2"
              onClick={downloadBlankCOATemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Template Kosong (.xlsx)
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* STEP 1: UPLOAD AREA (If no parsed data) */}
          {parsedData.length === 0 ? (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-4 ${
                  isDragging
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 scale-[0.99]'
                    : 'border-slate-300 dark:border-slate-700 hover:border-emerald-400 hover:bg-slate-50/50 dark:hover:bg-slate-800/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <FileSpreadsheet className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                    Pilih File Excel / CSV atau Tarik (Drag & Drop) ke Sini
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mendukung format file <strong>.xlsx</strong>, <strong>.xls</strong>, dan <strong>.csv</strong> (Maksimal 5MB)
                  </p>
                </div>

                <div className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors">
                  Pilih File dari Komputer
                </div>
              </div>

              {loading && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-center gap-3 text-emerald-800 dark:text-emerald-300 text-xs font-semibold animate-pulse">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Sedang memproses dan memvalidasi file Excel...</span>
                </div>
              )}

              {parseError && (
                <div className="p-4 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800 flex items-start gap-3 text-rose-800 dark:text-rose-300 text-xs">
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold">Gagal Mengimpor File</h5>
                    <p className="mt-0.5 text-rose-700 dark:text-rose-400">{parseError}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* STEP 2: PREVIEW & CONFLICT RESOLUTION */
            <div className="space-y-5">
              {/* Top summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Akun di File</div>
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{parsedData.length} Akun</div>
                </div>

                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
                  <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Akun Baru (Valid)
                  </div>
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{summary.validCount} Akun</div>
                </div>

                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900/50">
                  <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Sudah Ada di Database
                  </div>
                  <div className="text-lg font-bold text-amber-700 dark:text-amber-300">{summary.warningCount} Akun</div>
                </div>

                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/50">
                  <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    Perlu Perbaikan (Error)
                  </div>
                  <div className="text-lg font-bold text-rose-700 dark:text-rose-300">{summary.errorCount} Akun</div>
                </div>
              </div>

              {/* Import Options / Mode */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <span>Pilihan Penanganan Akun Duplikat / Sinkronisasi:</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      importMode === 'MERGE_UPDATE'
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'MERGE_UPDATE'}
                      onChange={() => setImportMode('MERGE_UPDATE')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="text-xs">
                      <div className="font-bold">Perbarui Akun yang Ada (Recommended)</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Tambahkan akun baru, dan update nama/kategori akun jika kode sudah ada.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      importMode === 'MERGE_SKIP'
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'MERGE_SKIP'}
                      onChange={() => setImportMode('MERGE_SKIP')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="text-xs">
                      <div className="font-bold">Lewati Akun yang Sudah Ada</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Hanya tambahkan akun dengan kode baru yang belum pernah terdaftar.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      importMode === 'REPLACE_ALL'
                        ? 'border-red-500 bg-red-50/70 dark:bg-red-950/40 text-red-900 dark:text-red-200 font-medium'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'REPLACE_ALL'}
                      onChange={() => setImportMode('REPLACE_ALL')}
                      className="mt-0.5 text-red-600 focus:ring-red-500"
                    />
                    <div className="text-xs">
                      <div className="font-bold text-red-600 dark:text-red-400">Ganti Seluruh COA (Reset Bersih)</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Hapus seluruh akun saat ini dan gantikan dengan daftar dari file Excel ini.
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Table search & filter tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  <button
                    onClick={() => setFilterTab('ALL')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      filterTab === 'ALL'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Semua ({parsedData.length})
                  </button>
                  <button
                    onClick={() => setFilterTab('VALID')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      filterTab === 'VALID'
                        ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Valid ({summary.validCount})
                  </button>
                  <button
                    onClick={() => setFilterTab('WARNING')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      filterTab === 'WARNING'
                        ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Sudah Ada ({summary.warningCount})
                  </button>
                  {summary.errorCount > 0 && (
                    <button
                      onClick={() => setFilterTab('ERROR')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                        filterTab === 'ERROR'
                          ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Error ({summary.errorCount})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari kode atau nama akun..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 w-56"
                    />
                  </div>

                  <button
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Ganti File
                  </button>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl max-h-72">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold sticky top-0 z-10 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5">Kode Akun</th>
                      <th className="p-2.5">Nama Akun</th>
                      <th className="p-2.5">Akun Induk</th>
                      <th className="p-2.5 text-center">Header?</th>
                      <th className="p-2.5">Kategori</th>
                      <th className="p-2.5">Tipe Akun</th>
                      <th className="p-2.5">Saldo Normal</th>
                      <th className="p-2.5 text-right">Saldo Awal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredItems.map((item, idx) => (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 ${
                          item.validationStatus === 'ERROR'
                            ? 'bg-rose-50/50 dark:bg-rose-950/20'
                            : item.validationStatus === 'WARNING'
                            ? 'bg-amber-50/30 dark:bg-amber-950/10'
                            : item.isHeader
                            ? 'bg-emerald-50/20 dark:bg-emerald-950/10'
                            : ''
                        }`}
                      >
                        <td className="p-2.5">
                          {item.validationStatus === 'VALID' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold text-[10px]">
                              <Check className="w-3 h-3" />
                              Valid
                            </span>
                          )}
                          {item.validationStatus === 'WARNING' && (
                            <span
                              title={item.validationMessage}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold text-[10px] cursor-help"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              Sudah Ada
                            </span>
                          )}
                          {item.validationStatus === 'ERROR' && (
                            <span
                              title={item.validationMessage}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-semibold text-[10px] cursor-help"
                            >
                              <XCircle className="w-3 h-3" />
                              Error
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                          <div className="flex items-center gap-1">
                            {item.parentCode && <span className="text-slate-400 font-normal select-none">↳</span>}
                            <span>{item.code}</span>
                          </div>
                        </td>
                        <td className="p-2.5 font-medium text-slate-800 dark:text-slate-200">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={item.isHeader ? 'font-bold text-emerald-700 dark:text-emerald-300' : ''}>
                              {item.name}
                            </span>
                            {item.isHeader && (
                              <span className="px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-[9px] rounded font-bold uppercase">
                                Header
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-2.5 font-mono text-slate-500 dark:text-slate-400">{item.parentCode || '-'}</td>
                        <td className="p-2.5 text-center">
                          {item.isHeader ? (
                            <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                              Ya (Induk)
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Tidak</span>
                          )}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-md font-semibold text-[10px] ${
                              item.category === 'ASET'
                                ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                                : item.category === 'KEWAJIBAN'
                                ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                : item.category === 'EKUITAS'
                                ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                                : item.category === 'PENDAPATAN'
                                ? 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                                : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {item.category}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-600 dark:text-slate-400">{item.accountType || '-'}</td>
                        <td className="p-2.5 font-semibold text-slate-700 dark:text-slate-300">{item.normalBalance}</td>
                        <td className="p-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                          {item.isHeader ? (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 italic">
                              (Auto-Sum)
                            </span>
                          ) : (
                            item.initialBalance.toLocaleString('id-ID')
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            id="cancel-coa-import-btn"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors"
          >
            Batal
          </button>

          {parsedData.length > 0 && (
            <div className="flex items-center gap-3">
              <button
                id="execute-coa-import-btn"
                onClick={handleExecuteImport}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.01]"
              >
                <span>Proses Import ({summary.validCount + summary.warningCount} Akun)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
