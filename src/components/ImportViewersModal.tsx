import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Download,
  Upload,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  X,
  Eye,
  RefreshCw,
  FileText,
  UserCheck,
  Check,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { DatabaseMeta } from '../types';
import { importViewersToDatabase } from '../utils/storage';
import { syncDatabaseMetaToCloud } from '../utils/firestoreSync';

interface ImportViewersModalProps {
  isOpen: boolean;
  onClose: () => void;
  database: DatabaseMeta;
  onSuccess: (updatedDb: DatabaseMeta, message: string) => void;
}

interface ParsedViewerRow {
  email: string;
  roleTitle: string;
  isValid: boolean;
  validationError?: string;
  isExisting: boolean;
}

export const ImportViewersModal: React.FC<ImportViewersModalProps> = ({
  isOpen,
  onClose,
  database,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedViewerRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentViewers = (database.viewerEmails || []).map((e) => (e || '').trim().toLowerCase());

  // 1. Download Excel Template (.xlsx)
  const handleDownloadXlsxTemplate = () => {
    const templateData = [
      {
        'AKUN GOOGLE': 'budi.pengawas@gmail.com',
        'KEDUDUKAN PENGLIHAT': 'Dewan Pengawas',
      },
      {
        'AKUN GOOGLE': 'siti.auditor@gmail.com',
        'KEDUDUKAN PENGLIHAT': 'Auditor Independen',
      },
      {
        'AKUN GOOGLE': 'hendra.komisaris@gmail.com',
        'KEDUDUKAN PENGLIHAT': 'Komisaris',
      },
      {
        'AKUN GOOGLE': 'dewi.pengurus@gmail.com',
        'KEDUDUKAN PENGLIHAT': 'Pengurus Organisasi',
      },
      {
        'AKUN GOOGLE': 'mitra.kerjasama@gmail.com',
        'KEDUDUKAN PENGLIHAT': 'Mitra Kerjasama / Donatur',
      },
      {
        'AKUN GOOGLE': 'ahmad.anggota@gmail.com',
        'KEDUDUKAN PENGLIHAT': 'Anggota Organisasi',
      },
      {
        'AKUN GOOGLE': 'staff.reviewer@gmail.com',
        'KEDUDUKAN PENGLIHAT': 'Staff Reviewer',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);

    // Auto-fit column widths
    worksheet['!cols'] = [
      { wch: 35 }, // AKUN GOOGLE
      { wch: 35 }, // KEDUDUKAN PENGLIHAT
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Peran Penglihat');
    XLSX.writeFile(workbook, 'Template_Import_Peran_Penglihat.xlsx');
  };

  // 2. Download CSV Template (.csv)
  const handleDownloadCsvTemplate = () => {
    const csvContent =
      'AKUN GOOGLE,KEDUDUKAN PENGLIHAT\n' +
      'budi.pengawas@gmail.com,Dewan Pengawas\n' +
      'siti.auditor@gmail.com,Auditor Independen\n' +
      'hendra.komisaris@gmail.com,Komisaris\n' +
      'dewi.pengurus@gmail.com,Pengurus Organisasi\n' +
      'mitra.kerjasama@gmail.com,Mitra Kerjasama\n' +
      'ahmad.anggota@gmail.com,Anggota Organisasi\n' +
      'staff.reviewer@gmail.com,Staff Reviewer\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'Template_Import_Peran_Penglihat.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 3. Handle File Selection & Parse
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    processUploadedFile(selectedFile);
  };

  const processUploadedFile = (uploadedFile: File) => {
    setErrorMsg('');
    setFile(uploadedFile);
    setIsLoading(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result;
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          throw new Error('File excel kosong atau tidak memiliki lembar kerja (worksheet).');
        }

        const sheet = workbook.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '', header: 1 });

        if (!rawJson || rawJson.length < 2) {
          throw new Error('File tidak memiliki data atau hanya berisi baris judul.');
        }

        // Detect Header Columns in first row
        const headers: string[] = (rawJson[0] || []).map((h: any) => String(h || '').trim().toUpperCase());
        
        let emailColIdx = headers.findIndex((h) =>
          h.includes('EMAIL') || h.includes('AKUN') || h.includes('GOOGLE') || h.includes('USER') || h.includes('MAIL')
        );
        let roleColIdx = headers.findIndex((h) =>
          h.includes('PERAN') || h.includes('KEDUDUKAN') || h.includes('JABATAN') || h.includes('ROLE') || h.includes('STATUS') || h.includes('POSISI')
        );

        // Fallback default: Column 0 = Email, Column 1 = Role if not detected
        if (emailColIdx === -1) emailColIdx = 0;
        if (roleColIdx === -1) roleColIdx = 1;

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const rows: ParsedViewerRow[] = [];
        const seenEmailsInFile = new Set<string>();

        for (let i = 1; i < rawJson.length; i++) {
          const rowData = rawJson[i];
          if (!rowData || rowData.length === 0) continue;

          const rawEmail = String(rowData[emailColIdx] || '').trim();
          const rawRole = String(rowData[roleColIdx] || '').trim() || 'Dewan Pengawas';

          if (!rawEmail && !rawRole) continue; // skip totally blank rows

          const cleanEmail = rawEmail.toLowerCase();
          let isValid = true;
          let validationError = '';

          if (!cleanEmail) {
            isValid = false;
            validationError = 'Email kosong';
          } else if (!emailRegex.test(cleanEmail)) {
            isValid = false;
            validationError = 'Format email tidak valid';
          } else if (seenEmailsInFile.has(cleanEmail)) {
            isValid = false;
            validationError = 'Duplikat dalam file';
          }

          if (cleanEmail) {
            seenEmailsInFile.add(cleanEmail);
          }

          rows.push({
            email: cleanEmail || rawEmail,
            roleTitle: rawRole,
            isValid,
            validationError,
            isExisting: currentViewers.includes(cleanEmail),
          });
        }

        if (rows.length === 0) {
          throw new Error('Tidak ada baris data valid yang ditemukan pada file.');
        }

        setParsedRows(rows);
      } catch (err: any) {
        console.error('Error parsing excel:', err);
        setErrorMsg(err.message || 'Gagal membaca format file Excel. Pastikan format file sesuai template.');
        setParsedRows([]);
      } finally {
        setIsLoading(false);
      }
    };

    reader.onerror = () => {
      setErrorMsg('Gagal membaca file dari komputer.');
      setIsLoading(false);
    };

    reader.readAsArrayBuffer(uploadedFile);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  // 4. Execute Import
  const handleExecuteImport = () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      setErrorMsg('Tidak ada baris data yang valid untuk diimpor.');
      return;
    }

    try {
      const entries = validRows.map((r) => ({
        email: r.email,
        roleTitle: r.roleTitle,
      }));

      const { updatedMeta, addedCount, updatedCount } = importViewersToDatabase(
        database.id,
        entries,
        replaceExisting
      );

      if (updatedMeta) {
        syncDatabaseMetaToCloud(updatedMeta);
        const msg = `Berhasil mengimpor ${validRows.length} akun penglihat (${addedCount} baru ditambahkan, ${updatedCount} peran diperbarui).`;
        onSuccess(updatedMeta, msg);
        onClose();
      } else {
        throw new Error('Gagal menyimpan perubahan ke database.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat mengimpor data.');
    }
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.filter((r) => !r.isValid).length;
  const existingCount = parsedRows.filter((r) => r.isValid && r.isExisting).length;

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Import Peran Penglihat dari Excel</span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-950/90 text-indigo-300 border border-indigo-700/60 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-indigo-400" />
                  <span>Pemilik & Administrator</span>
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 rounded-full">
                  2 Kolom
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Database: <span className="font-semibold text-slate-200">{database.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Template Download & Guide Banner */}
          <div className="bg-slate-950/80 border border-emerald-500/30 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-bold text-white text-xs">Template File 2 Kolom:</span>
                <span className="text-slate-400 text-[11px]">(Kolom 1: Akun Google, Kolom 2: Peran Penglihat)</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadXlsxTemplate}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer text-xs"
                  title="Unduh Template Microsoft Excel .xlsx"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Template .xlsx</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold flex items-center gap-1.5 transition-all border border-slate-700 active:scale-95 cursor-pointer text-xs"
                  title="Unduh Format CSV .csv"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh .csv</span>
                </button>
              </div>
            </div>

            {/* Toggle Panduan */}
            <div className="pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setShowGuide(!showGuide)}
                className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 text-[11px] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showGuide ? 'Sembunyikan Cara Membuat File Excel' : 'Lihat Cara Membuat & Mengisi Excel Sendiri'}</span>
              </button>

              {showGuide && (
                <div className="mt-3 p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2 text-slate-300 leading-relaxed text-[11px] animate-in fade-in">
                  <div className="font-bold text-white text-xs flex items-center gap-1.5 text-emerald-300">
                    <FileText className="w-4 h-4" />
                    <span>Panduan Format Excel 2 Kolom:</span>
                  </div>
                  <ol className="list-decimal pl-4 space-y-1.5 text-slate-300">
                    <li>
                      <strong className="text-white">Buka Excel / Google Sheets</strong> dan buat file baru.
                    </li>
                    <li>
                      <strong className="text-white">Baris 1 (Judul Kolom):</strong>
                      <div className="grid grid-cols-2 gap-2 mt-1 font-mono text-[11px]">
                        <div className="bg-slate-950 px-2 py-1 rounded border border-slate-700 text-amber-300">
                          Kolom A: <strong>AKUN GOOGLE</strong>
                        </div>
                        <div className="bg-slate-950 px-2 py-1 rounded border border-slate-700 text-emerald-300">
                          Kolom B: <strong>KEDUDUKAN PENGLIHAT</strong>
                        </div>
                      </div>
                    </li>
                    <li>
                      <strong className="text-white">Baris 2 dst (Data Anggota):</strong>
                      <div className="space-y-1 mt-1 text-[10px] text-slate-400">
                        <p>• <strong>Kolom A:</strong> Masukkan alamat email Google aktif (contoh: <code>pengawas.yayasan@gmail.com</code>).</p>
                        <p>• <strong>Kolom B:</strong> Masukkan kedudukan/peran penglihat yang diinginkan, misalnya:
                          <span className="text-slate-200"> <em>Dewan Pengawas, Auditor Independen, Pengurus Organisasi, Mitra, Anggota, Komisaris, Direktur, Manajer Keuangan, Staff Reviewer</em></span>, atau ketik nama jabatan kustom organisasi Anda.
                        </p>
                      </div>
                    </li>
                    <li>
                      <strong className="text-white">Simpan File</strong> dalam format <code>.xlsx</code> atau <code>.csv</code>, lalu tarik atau pilih file pada area upload di bawah.
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>

          {/* Upload Area */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 hover:border-emerald-500/80 bg-slate-950/40 hover:bg-emerald-950/10 rounded-2xl p-6 text-center cursor-pointer transition-all space-y-2 group"
            >
              <div className="w-12 h-12 rounded-2xl bg-slate-800 group-hover:bg-emerald-600/20 text-slate-400 group-hover:text-emerald-400 border border-slate-700 group-hover:border-emerald-500/50 flex items-center justify-center mx-auto transition-colors">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-white group-hover:text-emerald-300">
                  {file ? file.name : 'Klik untuk Memilih File Excel (.xlsx / .csv) atau Tarik ke Sini'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Mendukung format file <strong>.xlsx</strong>, <strong>.xls</strong>, dan <strong>.csv</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-xl text-rose-200 text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Preview Section */}
          {parsedRows.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-xs">Hasil Pembacaan File:</span>
                  <span className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded-md font-mono text-[11px]">
                    Total: {parsedRows.length} Baris
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 rounded-md font-semibold text-[11px]">
                    {validCount} Siap Impor
                  </span>
                  {invalidCount > 0 && (
                    <span className="px-2 py-0.5 bg-rose-950 text-rose-300 border border-rose-800 rounded-md font-semibold text-[11px]">
                      {invalidCount} Gagal/Tidak Valid
                    </span>
                  )}
                </div>

                {/* Replace vs Merge Option */}
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none text-[11px]">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-emerald-600 focus:ring-0"
                  />
                  <span>Gantikan seluruh daftar penglihat lama</span>
                </label>
              </div>

              {/* Table Preview */}
              <div className="border border-slate-800 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-950/90 text-slate-400 text-[11px] sticky top-0 border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-3 w-10">No</th>
                      <th className="py-2 px-3">Akun Google (Email)</th>
                      <th className="py-2 px-3">Kedudukan / Peran Penglihat</th>
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 bg-slate-900/60">
                    {parsedRows.map((row, idx) => (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-800/40 transition-colors ${
                          !row.isValid ? 'bg-rose-950/20' : ''
                        }`}
                      >
                        <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 font-mono font-medium text-slate-200">
                          {row.email}
                        </td>
                        <td className="py-2 px-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/90 text-emerald-300 border border-emerald-800">
                            {row.roleTitle}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          {row.isValid ? (
                            row.isExisting ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400">
                                <RefreshCw className="w-3 h-3" />
                                <span>Perbarui Peran</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                                <Check className="w-3 h-3" />
                                <span>Akun Baru</span>
                              </span>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{row.validationError || 'Tidak Valid'}</span>
                            </span>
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
        <div className="flex items-center justify-between p-4 border-t border-slate-800 bg-slate-950/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Batal
          </button>

          <div className="flex items-center gap-2">
            {parsedRows.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setParsedRows([]);
                  setErrorMsg('');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Reset
              </button>
            )}

            <button
              type="button"
              disabled={validCount === 0 || isLoading}
              onClick={handleExecuteImport}
              className={`px-5 py-2 text-white text-xs font-bold rounded-xl transition-all shadow-lg flex items-center gap-2 cursor-pointer active:scale-95 ${
                validCount > 0 && !isLoading
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-50'
              }`}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Proses Impor ({validCount} Akun Penglihat)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
