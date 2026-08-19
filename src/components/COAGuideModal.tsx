import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Download,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Layers,
  FileText,
  Table,
  ArrowRight,
  Info,
} from 'lucide-react';
import { downloadCOAExcelFile, downloadBlankCOATemplate, downloadCOACSVTemplate } from '../utils/coaExcelHelper';
import { INITIAL_ACCOUNTS } from '../data/initialData';

interface COAGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenImport?: () => void;
}

export const COAGuideModal: React.FC<COAGuideModalProps> = ({ isOpen, onClose, onOpenImport }) => {
  const [activeTab, setActiveTab] = useState<'KOLOM' | 'KATEGORI' | 'HIERARKI' | 'TIPS'>('KOLOM');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        id="coa-guide-modal-card"
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-600 to-teal-700 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Panduan & Format Template Excel Akun COA</h2>
              <p className="text-xs text-emerald-100">
                Standar Chart of Accounts (COA) Lembaga Nirlaba & Organisasi Sosial (ISAK 35 / PSAK 45)
              </p>
            </div>
          </div>
          <button
            id="close-coa-guide-btn"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Download Bar */}
        <div className="bg-emerald-50/80 dark:bg-emerald-950/40 border-b border-emerald-100 dark:border-emerald-900/50 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-900 dark:text-emerald-300">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Download template resmi untuk langsung dipakai di Microsoft Excel / Google Sheets:</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="download-coa-template-full-btn"
              onClick={() => downloadCOAExcelFile(INITIAL_ACCOUNTS, 'Template_COA_Nirlaba_Lengkap.xlsx')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Template Nirlaba Lengkap (.xlsx)
            </button>
            <button
              id="download-coa-template-blank-btn"
              onClick={downloadBlankCOATemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Template Kosong (.xlsx)
            </button>
            <button
              id="download-coa-template-csv-btn"
              onClick={downloadCOACSVTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              CSV (.csv)
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 bg-slate-50 dark:bg-slate-800/40">
          <button
            onClick={() => setActiveTab('KOLOM')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'KOLOM'
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-800'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Table className="w-4 h-4" />
            1. Struktur Kolom Excel
          </button>
          <button
            onClick={() => setActiveTab('KATEGORI')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'KATEGORI'
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-800'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            2. Kategori & Saldo Normal
          </button>
          <button
            onClick={() => setActiveTab('HIERARKI')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'HIERARKI'
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-800'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            3. Contoh Akun Induk & Anak
          </button>
          <button
            onClick={() => setActiveTab('TIPS')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'TIPS'
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-800'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            4. Petunjuk & Tips Sukses Import
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm text-slate-700 dark:text-slate-300">
          {activeTab === 'KOLOM' && (
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 rounded-xl p-4 flex gap-3">
                <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-900 dark:text-blue-300 leading-relaxed">
                  <span className="font-bold">Baris Pertama (Row 1)</span> pada file Excel wajib berisi judul/nama kolom berikut. Urutan kolom dapat bebas karena sistem kami otomatis memetakan kolom berdasarkan kata kunci header.
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-3">Nama Kolom (Header)</th>
                      <th className="p-3">Wajib / Opsional</th>
                      <th className="p-3">Contoh Nilai</th>
                      <th className="p-3">Keterangan & Aturan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-sans">
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Kode Akun</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 rounded-md font-bold">Wajib</span></td>
                      <td className="p-3 font-mono font-bold">1-1100, 1-1155, 4-1110</td>
                      <td className="p-3">Kode unik akun. Tidak boleh ada duplikasi kode akun dalam file.</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Nama Akun</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 rounded-md font-bold">Wajib</span></td>
                      <td className="p-3">BSI, Zakat Infaq Shadaqah</td>
                      <td className="p-3">Nama lengkap akun buku besar / sub-buku besar.</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">Akun Induk</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-md">Opsional</span></td>
                      <td className="p-3 font-mono">1-1100, 1-2000, 4-1000</td>
                      <td className="p-3">Kode akun induk jika akun ini merupakan sub-akun anak. Kosongkan untuk akun tingkat utama.</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50 bg-emerald-50/30 dark:bg-emerald-950/20">
                      <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-300">Akun Header?</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-md font-bold">Penting</span></td>
                      <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-300">Ya / Tidak</td>
                      <td className="p-3">
                        Isi <strong>Ya</strong> jika akun adalah Akun Induk (Header), atau <strong>Tidak</strong> untuk akun transaksi operasional.
                        <div className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-1">
                          *Akun Header tidak dapat dipakai transaksi. Nominal saldonya otomatis merupakan penjumlahan seluruh akun anak di bawahnya.
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Kategori</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 rounded-md font-bold">Wajib</span></td>
                      <td className="p-3">Aset, Liabilitas, Ekuitas, Pendapatan, Beban</td>
                      <td className="p-3">Kelompok akun utama laporan keuangan.</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">Tipe Akun</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-md">Opsional</span></td>
                      <td className="p-3">Header / Induk, Kas/Bank, Aktiva Tetap</td>
                      <td className="p-3">Jenis klasifikasi akun kas/bank, piutang, aset tetap, atau header.</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Saldo Normal</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 rounded-md font-bold">Wajib</span></td>
                      <td className="p-3 font-semibold text-blue-600">Debit / Kredit</td>
                      <td className="p-3">Posisi saldo normal ketika bertambah (Debit atau Kredit).</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">Mata Uang</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-md">Opsional</span></td>
                      <td className="p-3">IDR, USD</td>
                      <td className="p-3">Default adalah IDR (Rupiah Indonesia).</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">Saldo Awal</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-md">Opsional</span></td>
                      <td className="p-3 font-mono">15000000 (Isi 0 untuk Header)</td>
                      <td className="p-3">Nilai saldo awal pembukuan akun transaksi murni angka tanpa titik. Untuk Akun Header selalu isi 0.</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">Keterangan</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-md">Opsional</span></td>
                      <td className="p-3">Rekening Operasional BSI</td>
                      <td className="p-3">Deskripsi peruntukan atau catatan internal akun.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'KATEGORI' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Aturan Nilai Kategori & Saldo Normal
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-600"></span>
                    <h4 className="font-bold text-emerald-900 dark:text-emerald-300">1. Kelompok Aset (Aktiva)</h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                    Kode awal <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200">1-xxxx</code>
                  </p>
                  <ul className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                    <li>• <strong>Aset Lancar:</strong> Kas, Bank, Dana, OVO, BSI, Piutang, Persediaan, Uang Muka (Saldo Normal: <strong>Debit</strong>).</li>
                    <li>• <strong>Aset Tetap:</strong> Tanah, Gedung, Kendaraan, Peralatan Kantor (Saldo Normal: <strong>Debit</strong>).</li>
                    <li>• <strong>Akumulasi Penyusutan (Kontra Aset):</strong> Akumulasi Gedung, Kendaraan, Inventaris (Saldo Normal: <strong>Kredit</strong>).</li>
                  </ul>
                </div>

                <div className="p-4 bg-amber-50/50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full bg-amber-600"></span>
                    <h4 className="font-bold text-amber-900 dark:text-amber-300">2. Kelompok Liabilitas (Kewajiban)</h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                    Kode awal <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200">2-xxxx</code>
                  </p>
                  <ul className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                    <li>• <strong>Utang Lancar:</strong> Utang Usaha, Utang Biaya, Utang Pajak, Dana Program Belum Dijalankan (Saldo Normal: <strong>Kredit</strong>).</li>
                    <li>• <strong>Utang Jangka Panjang:</strong> Utang Lembaga Pembiayaan / Bank (Saldo Normal: <strong>Kredit</strong>).</li>
                  </ul>
                </div>

                <div className="p-4 bg-purple-50/50 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-900/50">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full bg-purple-600"></span>
                    <h4 className="font-bold text-purple-900 dark:text-purple-300">3. Ekuitas / Aset Neto (ISAK 35)</h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                    Kode awal <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200">3-xxxx</code>
                  </p>
                  <ul className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                    <li>• <strong>Aset Neto Tidak Terikat:</strong> Saldo Awal Aset Neto, Surplus/Defisit Tahun Berjalan (Saldo Normal: <strong>Kredit</strong>).</li>
                    <li>• <strong>Aset Neto Terikat:</strong> Terikat Temporer (waktu/program) & Terikat Permanen / Wakaf (Saldo Normal: <strong>Kredit</strong>).</li>
                  </ul>
                </div>

                <div className="p-4 bg-teal-50/50 dark:bg-teal-950/30 rounded-xl border border-teal-200 dark:border-teal-900/50">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full bg-teal-600"></span>
                    <h4 className="font-bold text-teal-900 dark:text-teal-300">4. Pendapatan & Penerimaan Nirlaba</h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                    Kode awal <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200">4-xxxx</code> & <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200">7-xxxx</code>
                  </p>
                  <ul className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                    <li>• <strong>Penerimaan Tidak Terikat:</strong> Donasi Umum, ZIS, Iuran Anggota, Jasa Layanan Usaha Sosial (Saldo Normal: <strong>Kredit</strong>).</li>
                    <li>• <strong>Penerimaan Terikat:</strong> Donasi Terikat Program, Donasi Pembangunan Gedung (Saldo Normal: <strong>Kredit</strong>).</li>
                    <li>• <strong>Penerimaan Lainnya:</strong> Bagi Hasil Rekening BSI/Bank, Jasa Giro (Saldo Normal: <strong>Kredit</strong>).</li>
                  </ul>
                </div>

                <div className="p-4 bg-rose-50/50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900/50 md:col-span-2">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full bg-rose-600"></span>
                    <h4 className="font-bold text-rose-900 dark:text-rose-300">5. Beban Fungsional & Lainnya</h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                    Kode awal <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200">5-xxxx</code> & <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200">6-xxxx</code>
                  </p>
                  <ul className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                    <li>• <strong>Beban Program:</strong> Kegiatan Lapangan, Bantuan Sosial Sembako, Gaji Fasilitator Program (Saldo Normal: <strong>Debit</strong>).</li>
                    <li>• <strong>Beban Administrasi & Umum:</strong> Gaji Staf Kantor, Listrik/Air/Internet, ATK, Penyusutan, Perbaikan (Saldo Normal: <strong>Debit</strong>).</li>
                    <li>• <strong>Beban Penggalangan Dana:</strong> Kampanye Donasi Media Sosial, Event Promosi (Saldo Normal: <strong>Debit</strong>).</li>
                    <li>• <strong>Beban Lainnya:</strong> Admin Bank, Pajak Bunga Bank (Saldo Normal: <strong>Debit</strong>).</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'HIERARKI' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Contoh Struktur Hierarki (Akun Induk vs Sub-Akun)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Dengan menetapkan <strong>Akun Header? = Ya</strong> pada induk dan mengisi kolom <strong>Akun Induk</strong> pada akun anak, saldo induk akan <strong>otomatis diakumulasikan (dijumlahkan)</strong> dari seluruh akun anak di bawahnya tanpa risiko penghitungan ganda (double-counting) pada laporan keuangan:
              </p>

              <div className="bg-slate-900 text-slate-100 rounded-xl p-4 font-mono text-xs space-y-2 overflow-x-auto">
                <div className="text-emerald-400 font-bold flex items-center gap-2">
                  <span>1-1100 Setara Kas Bank</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded">HEADER [Saldo Awal: 0]</span>
                </div>
                <div className="pl-6 text-slate-300">├── 1-1111 Kas On Hand (Tunai) [Induk: 1-1100, Header: Tidak, Saldo: Rp 5.000.000]</div>
                <div className="pl-6 text-slate-300">├── 1-1155 Bank BSI Operasional [Induk: 1-1100, Header: Tidak, Saldo: Rp 25.000.000]</div>
                <div className="pl-6 text-emerald-300 text-[11px] font-sans">↳ *Saldo Akun 1-1100 di Neraca otomatis tampil Rp 30.000.000</div>

                <div className="pt-2 text-emerald-400 font-bold flex items-center gap-2">
                  <span>1-2000 Aset Tetap</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded">HEADER [Saldo Awal: 0]</span>
                </div>
                <div className="pl-6 text-slate-300">├── 1-2001 Tanah [Induk: 1-2000, Header: Tidak]</div>
                <div className="pl-6 text-slate-300">├── 1-2011 Gedung dan Bangunan [Induk: 1-2000, Header: Tidak]</div>
                <div className="pl-6 text-slate-300">└── 1-2022 Kendaraan Operasional [Induk: 1-2000, Header: Tidak]</div>

                <div className="pt-2 text-emerald-400 font-bold flex items-center gap-2">
                  <span>5-1000 Beban Program Utama</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded">HEADER [Saldo Awal: 0]</span>
                </div>
                <div className="pl-6 text-slate-300">├── 5-1110 Beban Pelaksanaan Program [Induk: 5-1000, Header: Tidak]</div>
                <div className="pl-6 text-slate-300">├── 5-1120 Beban Penyaluran Bantuan Sosial [Induk: 5-1000, Header: Tidak]</div>
                <div className="pl-6 text-slate-300">└── 5-1130 Beban Honorarium Tim Program [Induk: 5-1000, Header: Tidak]</div>
              </div>
            </div>
          )}

          {activeTab === 'TIPS' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tips Penting Format Excel & CSV
              </h3>

              <div className="space-y-3">
                <div className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-xs text-slate-900 dark:text-slate-100">1. Aturan Akun Header & Transaksi</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Akun Header berfungsi sebagai pengelompok / payung laporan. Akun Header <strong>tidak dapat dipilih pada entri transaksi</strong> (Kas Masuk/Keluar, Jurnal). Pastikan transaksi selalu dialokasikan ke akun anak operasional.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-xs text-slate-900 dark:text-slate-100">2. Saldo Awal Akun Header Selalu Diisi 0</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Anda tidak perlu menginput saldo awal pada baris akun Header karena sistem otomatis menjumlahkan total saldo dari seluruh akun anak di bawahnya.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-xs text-slate-900 dark:text-slate-100">3. Jangan Menggabungkan Sel (No Merged Cells)</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Pastikan setiap baris berisi 1 data akun mandiri. Jangan memakai fitur Merge Cell pada Microsoft Excel.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-xs text-slate-900 dark:text-slate-100">4. Ekspor dari Software Akuntansi Lain</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Jika Anda memiliki COA dari Accurate, Zahir, Jurnal.id, atau SAP, ekspor ke Excel lalu sesuaikan nama kolomnya dengan template di atas.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors"
          >
            Tutup Panduan
          </button>

          {onOpenImport && (
            <button
              onClick={() => {
                onClose();
                onOpenImport();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors"
            >
              <span>Buka Menu Import Akun Excel</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
