import * as XLSX from 'xlsx';
import { Account, AccountCategory, AccountSubcategory, NormalBalance } from '../types';
import { sanitizeAccountCode } from './storage';
import { getAccountSubcategory } from './accounting';

export interface ParsedCOAItem {
  id?: string;
  code: string;
  name: string;
  parentCode?: string;
  category: AccountCategory;
  subcategory?: AccountSubcategory;
  accountType?: string;
  normalBalance: NormalBalance;
  isCashBank: boolean;
  currency: string;
  isHeader?: boolean;
  initialBalance: number;
  description?: string;
  validationStatus: 'VALID' | 'WARNING' | 'ERROR';
  validationMessage?: string;
  isExisting?: boolean;
}

/**
 * Normalizes string input to standard AccountCategory
 */
export function normalizeCategory(raw: string): { category: AccountCategory; subcategory?: AccountSubcategory } {
  const text = (raw || '').toLowerCase().trim();

  if (text.includes('aset') || text.includes('aktiva') || text.includes('harta') || text.startsWith('1')) {
    if (text.includes('tetap') || text.includes('penyusutan') || text.includes('tidak lancar')) {
      return { category: 'ASET', subcategory: 'ASET_TETAP' };
    }
    return { category: 'ASET', subcategory: 'ASET_LANCAR' };
  }

  if (
    text.includes('liabilitas') ||
    text.includes('kewajiban') ||
    text.includes('hutang') ||
    text.includes('utang') ||
    text.startsWith('2')
  ) {
    if (text.includes('panjang') || text.includes('pembiayaan')) {
      return { category: 'KEWAJIBAN', subcategory: 'UTANG_JANGKA_PANJANG' };
    }
    return { category: 'KEWAJIBAN', subcategory: 'UTANG_LANCAR' };
  }

  if (
    text.includes('ekuitas') ||
    text.includes('modal') ||
    text.includes('aset neto') ||
    text.includes('net asset') ||
    text.startsWith('3')
  ) {
    return { category: 'EKUITAS', subcategory: 'MODAL' };
  }

  if (
    text.includes('pendapatan') ||
    text.includes('penerimaan') ||
    text.includes('income') ||
    text.includes('revenue') ||
    text.startsWith('4') ||
    text.startsWith('7')
  ) {
    if (text.includes('lain') || text.includes('non') || text.startsWith('7') || text.includes('bunga')) {
      return { category: 'PENDAPATAN', subcategory: 'PENDAPATAN_LAINNYA' };
    }
    return { category: 'PENDAPATAN', subcategory: 'PENDAPATAN' };
  }

  if (
    text.includes('beban') ||
    text.includes('biaya') ||
    text.includes('expense') ||
    text.startsWith('5') ||
    text.startsWith('6')
  ) {
    if (text.includes('pokok') || text.includes('hpp')) {
      return { category: 'BEBAN', subcategory: 'HPP' };
    }
    if (text.includes('lain') || text.includes('non') || text.startsWith('6') || text.includes('admin bank')) {
      return { category: 'BEBAN', subcategory: 'BEBAN_LAINNYA' };
    }
    return { category: 'BEBAN', subcategory: 'BEBAN' };
  }

  return { category: 'ASET', subcategory: 'ASET_LANCAR' };
}

/**
 * Normalizes string input to NormalBalance ('DEBIT' | 'KREDIT')
 */
export function normalizeNormalBalance(raw: string, category: AccountCategory, name?: string): NormalBalance {
  const text = (raw || '').toLowerCase().trim();
  const lowerName = (name || '').toLowerCase();

  // Contra asset exceptions
  if (lowerName.includes('akumulasi penyusutan') || lowerName.includes('akum. penyusutan')) {
    return 'KREDIT';
  }

  if (text === 'd' || text === 'debit' || text === 'dr' || text === 'debet') {
    return 'DEBIT';
  }
  if (text === 'k' || text === 'kredit' || text === 'cr' || text === 'credit') {
    return 'KREDIT';
  }

  // Default by category
  if (category === 'ASET' || category === 'BEBAN') {
    return 'DEBIT';
  }
  return 'KREDIT';
}

/**
 * Generates an official pre-filled Excel file with all COA accounts & Guide Sheet
 */
export function downloadCOAExcelFile(accounts: Account[], filename: string = 'Template_Akun_COA_Nirlaba.xlsx'): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Main COA Table
  const coaRows = accounts.map((acc) => ({
    'Kode Akun': acc.code,
    'Nama Akun': acc.name,
    'Akun Induk': acc.parentCode || '',
    'Akun Header?': acc.isHeader ? 'Ya' : 'Tidak',
    'Kategori': acc.category === 'EKUITAS' ? 'Ekuitas' : acc.category === 'KEWAJIBAN' ? 'Liabilitas' : acc.category === 'PENDAPATAN' ? 'Pendapatan' : acc.category === 'BEBAN' ? 'Beban' : 'Aset',
    'Tipe Akun': acc.isHeader ? 'Header / Induk' : (acc.accountType || (acc.isCashBank ? 'Kas/Bank' : acc.subcategory || 'Standar')),
    'Saldo Normal': acc.normalBalance === 'DEBIT' ? 'Debit' : 'Kredit',
    'Mata Uang': acc.currency || 'IDR',
    'Saldo Awal': acc.isHeader ? 0 : (acc.initialBalance || 0),
    'Keterangan': acc.description || (acc.isHeader ? 'Akun Induk / Header (Saldo dihitung otomatis dari akun anak)' : ''),
  }));

  const wsCOA = XLSX.utils.json_to_sheet(coaRows);

  // Column width definitions for aesthetic readability
  wsCOA['!cols'] = [
    { wch: 14 }, // Kode Akun
    { wch: 42 }, // Nama Akun
    { wch: 14 }, // Akun Induk
    { wch: 14 }, // Akun Header?
    { wch: 16 }, // Kategori
    { wch: 24 }, // Tipe Akun
    { wch: 14 }, // Saldo Normal
    { wch: 12 }, // Mata Uang
    { wch: 18 }, // Saldo Awal
    { wch: 45 }, // Keterangan
  ];

  XLSX.utils.book_append_sheet(wb, wsCOA, 'Template Akun COA');

  // Sheet 2: Petunjuk Pengisian
  const instructions = [
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': 'KOLOM & ATURAN PENGISIAN', 'PENJELASAN & NILAI VALID': '' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '1. Kode Akun (Wajib)', 'PENJELASAN & NILAI VALID': 'Kode unik akun (misal: 1-1100, 1-1111, 4-1110). Tidak boleh ada kode ganda.' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '2. Nama Akun (Wajib)', 'PENJELASAN & NILAI VALID': 'Nama akun lengkap (misal: Setara Kas Bank, Kas Operasional, Beban Gaji).' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '3. Akun Induk (Opsional)', 'PENJELASAN & NILAI VALID': 'Kode akun induk/header tempat akun ini bernaung (misal: isi 1-1100 jika akun ini adalah anak dari Setara Kas Bank).' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '4. Akun Header? (Wajib/Opsional)', 'PENJELASAN & NILAI VALID': 'Isi "Ya" untuk Akun Induk (Header) atau "Tidak" untuk akun operasional/transaksi. PENTING: Akun Header tidak dapat dipakai bertransaksi; saldonya otomatis merupakan penjumlahan seluruh akun anak.' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '5. Kategori (Wajib)', 'PENJELASAN & NILAI VALID': 'Pilihan: Aset | Liabilitas | Ekuitas | Pendapatan | Beban | Beban Lainnya | Penerimaan Lainnya' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '6. Tipe Akun (Opsional)', 'PENJELASAN & NILAI VALID': 'Header / Induk | Kas/Bank | Akun Piutang | Persediaan | Aktiva Lancar lainnya | Aktiva Tetap | Akumulasi Penyusutan | Akun Hutang | Hutang lancar lainnya | Hutang Jangka Panjang | Ekuitas | Pendapatan | Beban' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '7. Saldo Normal (Wajib)', 'PENJELASAN & NILAI VALID': 'Pilihan: Debit | Kredit (Umumnya Aset & Beban = Debit; Liabilitas, Ekuitas, Pendapatan = Kredit).' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '8. Mata Uang (Opsional)', 'PENJELASAN & NILAI VALID': 'Default: IDR' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '9. Saldo Awal (Opsional)', 'PENJELASAN & NILAI VALID': 'Angka saldo awal murni tanpa titik/koma desimal (misal: 15000000). Untuk Akun Header, selalu isi 0.' },
    { 'PETUNJUK PENGISIAN TEMPLATE COA EXCEL': '10. Keterangan (Opsional)', 'PENJELASAN & NILAI VALID': 'Catatan deskriptif mengenai fungsi dan peruntukan akun.' },
  ];

  const wsGuide = XLSX.utils.json_to_sheet(instructions);
  wsGuide['!cols'] = [{ wch: 35 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk & Format');

  // Trigger Download
  XLSX.writeFile(wb, filename);
}

/**
 * Generates a blank Excel template for users starting from scratch
 */
export function downloadBlankCOATemplate(): void {
  const sampleBlankRows = [
    {
      'Kode Akun': '1-1100',
      'Nama Akun': 'Setara Kas Bank',
      'Akun Induk': '',
      'Akun Header?': 'Ya',
      'Kategori': 'Aset',
      'Tipe Akun': 'Header / Induk',
      'Saldo Normal': 'Debit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 0,
      'Keterangan': 'Akun Induk Kas & Bank (Otomatis Menjumlahkan Saldo Anak)',
    },
    {
      'Kode Akun': '1-1111',
      'Nama Akun': 'Kas On Hand (Brankas)',
      'Akun Induk': '1-1100',
      'Akun Header?': 'Tidak',
      'Kategori': 'Aset',
      'Tipe Akun': 'Kas/Bank',
      'Saldo Normal': 'Debit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 5000000,
      'Keterangan': 'Kas Tunai Operasional',
    },
    {
      'Kode Akun': '1-1155',
      'Nama Akun': 'Bank BSI Operasional',
      'Akun Induk': '1-1100',
      'Akun Header?': 'Tidak',
      'Kategori': 'Aset',
      'Tipe Akun': 'Kas/Bank',
      'Saldo Normal': 'Debit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 25000000,
      'Keterangan': 'Rekening Utama BSI',
    },
    {
      'Kode Akun': '2-1100',
      'Nama Akun': 'Liabilitas Jangka Pendek',
      'Akun Induk': '',
      'Akun Header?': 'Ya',
      'Kategori': 'Liabilitas',
      'Tipe Akun': 'Header / Induk',
      'Saldo Normal': 'Kredit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 0,
      'Keterangan': 'Akun Induk Hutang Lancar',
    },
    {
      'Kode Akun': '2-1110',
      'Nama Akun': 'Utang Usaha / Vendor',
      'Akun Induk': '2-1100',
      'Akun Header?': 'Tidak',
      'Kategori': 'Liabilitas',
      'Tipe Akun': 'Akun Hutang',
      'Saldo Normal': 'Kredit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 0,
      'Keterangan': 'Kewajiban Pembayaran Vendor',
    },
    {
      'Kode Akun': '3-1110',
      'Nama Akun': 'Saldo Aset Neto Tidak Terikat',
      'Akun Induk': '',
      'Akun Header?': 'Tidak',
      'Kategori': 'Ekuitas',
      'Tipe Akun': 'Ekuitas',
      'Saldo Normal': 'Kredit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 30000000,
      'Keterangan': 'Modal / Ekuitas Awal Lembaga',
    },
    {
      'Kode Akun': '4-1000',
      'Nama Akun': 'Penerimaan Donasi & Bantuan',
      'Akun Induk': '',
      'Akun Header?': 'Ya',
      'Kategori': 'Pendapatan',
      'Tipe Akun': 'Header / Induk',
      'Saldo Normal': 'Kredit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 0,
      'Keterangan': 'Header Pendapatan Donasi',
    },
    {
      'Kode Akun': '4-1110',
      'Nama Akun': 'Hibah Sumbangan dan Donasi',
      'Akun Induk': '4-1000',
      'Akun Header?': 'Tidak',
      'Kategori': 'Pendapatan',
      'Tipe Akun': 'Pendapatan',
      'Saldo Normal': 'Kredit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 0,
      'Keterangan': 'Penerimaan Donasi Umum',
    },
    {
      'Kode Akun': '5-1000',
      'Nama Akun': 'Beban Program Sosial',
      'Akun Induk': '',
      'Akun Header?': 'Ya',
      'Kategori': 'Beban',
      'Tipe Akun': 'Header / Induk',
      'Saldo Normal': 'Debit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 0,
      'Keterangan': 'Header Beban Kegiatan',
    },
    {
      'Kode Akun': '5-1110',
      'Nama Akun': 'Beban Pelaksanaan Kegiatan Program',
      'Akun Induk': '5-1000',
      'Akun Header?': 'Tidak',
      'Kategori': 'Beban',
      'Tipe Akun': 'Beban',
      'Saldo Normal': 'Debit',
      'Mata Uang': 'IDR',
      'Saldo Awal': 0,
      'Keterangan': 'Beban Langsung Lapangan',
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleBlankRows);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 38 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 14 },
    { wch: 12 },
    { wch: 16 },
    { wch: 45 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Template Akun COA');
  XLSX.writeFile(wb, 'Template_Kosong_Akun_COA.xlsx');
}

/**
 * Generates a downloadable CSV template
 */
export function downloadCOACSVTemplate(): void {
  const csvContent =
    'Kode Akun,Nama Akun,Akun Induk,Akun Header?,Kategori,Tipe Akun,Saldo Normal,Mata Uang,Saldo Awal,Keterangan\n' +
    '1-1100,Setara Kas Bank,,Ya,Aset,Header / Induk,Debit,IDR,0,Akun Induk Kas & Bank\n' +
    '1-1111,Kas On Hand,1-1100,Tidak,Aset,Kas/Bank,Debit,IDR,0,Kas Tunai Operasional\n' +
    '1-1155,BSI Operasional,1-1100,Tidak,Aset,Kas/Bank,Debit,IDR,0,Bank Syariah Indonesia\n' +
    '2-1100,Liabilitas Jangka Pendek,,Ya,Liabilitas,Header / Induk,Kredit,IDR,0,Header Kewajiban\n' +
    '2-1110,Utang Usaha,2-1100,Tidak,Liabilitas,Akun Hutang,Kredit,IDR,0,Kewajiban Vendor\n' +
    '3-1110,Saldo Aset Neto Tidak Terikat,,Tidak,Ekuitas,Ekuitas,Kredit,IDR,0,Saldo Awal Modal\n' +
    '4-1000,Penerimaan Donasi & Bantuan,,Ya,Pendapatan,Header / Induk,Kredit,IDR,0,Header Pendapatan\n' +
    '4-1110,Hibah Sumbangan dan Donasi,4-1000,Tidak,Pendapatan,Pendapatan,Kredit,IDR,0,Penerimaan Donasi\n' +
    '5-1000,Beban Program Sosial,,Ya,Beban,Header / Induk,Debit,IDR,0,Header Beban Program\n' +
    '5-1110,Beban Pelaksanaan Kegiatan Program,5-1000,Tidak,Beban,Beban,Debit,IDR,0,Beban Program Sosial\n';

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', 'Template_Akun_COA.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Parses uploaded Excel or CSV file into ParsedCOAItem array with robust header mapping
 */
export async function parseCOAFile(file: File, existingAccounts: Account[]): Promise<{
  items: ParsedCOAItem[];
  validCount: number;
  warningCount: number;
  errorCount: number;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  if (workbook.SheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki lembar kerja (worksheet).');
  }

  // Use first sheet or sheet containing "COA" / "Akun"
  const sheetName = workbook.SheetNames.find((s) => s.toLowerCase().includes('coa') || s.toLowerCase().includes('akun')) || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

  if (!rawRows || rawRows.length < 2) {
    throw new Error('File Excel kosong atau tidak memiliki baris data.');
  }

  // Find header row (usually row 0 or row 1)
  let headerIndex = -1;
  for (let i = 0; i < Math.min(rawRows.length, 5); i++) {
    const row = rawRows[i].map((cell: any) => String(cell).toLowerCase().trim());
    if (
      row.some((c: string) => c.includes('kode') || c.includes('code') || c.includes('nomor akun')) &&
      row.some((c: string) => c.includes('nama') || c.includes('name') || c.includes('akun'))
    ) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) {
    headerIndex = 0; // Fallback to first row
  }

  const headers = rawRows[headerIndex].map((h: any) => String(h).toLowerCase().trim());

  // Map header column indexes
  const colCode = headers.findIndex((h: string) => h.includes('kode') || h.includes('code') || h === 'no akun' || h === 'no');
  const colName = headers.findIndex((h: string) => h.includes('nama') || h.includes('name') || h === 'akun' || h === 'keterangan akun');
  const colParent = headers.findIndex((h: string) => h.includes('akun induk') || h.includes('induk') || h.includes('parent') || h.includes('sub dari'));
  const colIsHeader = headers.findIndex((h: string) => h.includes('akun header') || h.includes('is_header') || h.includes('is header') || (h.includes('header') && !h.includes('induk')) || h.includes('induk?'));
  const colCategory = headers.findIndex((h: string) => h.includes('kategori') || h.includes('category') || h.includes('pos'));
  const colType = headers.findIndex((h: string) => h.includes('tipe') || h.includes('type') || h.includes('jenis'));
  const colBalance = headers.findIndex((h: string) => h.includes('saldo normal') || h.includes('normal') || h.includes('posisi'));
  const colCurrency = headers.findIndex((h: string) => h.includes('mata uang') || h.includes('currency') || h.includes('valuta'));
  const colInitialBal = headers.findIndex((h: string) => h.includes('saldo awal') || h.includes('opening') || h.includes('saldo'));
  const colDesc = headers.findIndex((h: string) => h.includes('keterangan') || h.includes('deskripsi') || h.includes('catatan') || h.includes('description'));

  const parsedItems: ParsedCOAItem[] = [];
  const seenCodes = new Set<string>();
  const existingCodeMap = new Map(existingAccounts.map((a) => [sanitizeAccountCode(a.code).toLowerCase(), a]));

  // First pass: collect all parent codes referenced in the sheet
  const referencedParentCodes = new Set<string>();
  for (let r = headerIndex + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.length === 0) continue;
    const rawParent = colParent !== -1 ? String(row[colParent] || '').trim() : '';
    const cleanParent = sanitizeAccountCode(rawParent);
    if (cleanParent) {
      referencedParentCodes.add(cleanParent.toLowerCase());
    }
  }

  for (let r = headerIndex + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.length === 0) continue;

    const rawCode = colCode !== -1 ? String(row[colCode] || '').trim() : String(row[0] || '').trim();
    const rawName = colName !== -1 ? String(row[colName] || '').trim() : String(row[1] || '').trim();

    // Skip empty or instruction rows
    if (!rawCode && !rawName) continue;
    if (rawCode.toLowerCase().includes('petunjuk') || rawCode.toLowerCase().includes('total')) continue;

    const cleanCode = sanitizeAccountCode(rawCode);
    const rawParent = colParent !== -1 ? String(row[colParent] || '').trim() : '';
    const cleanParent = sanitizeAccountCode(rawParent);

    const rawIsHeader = colIsHeader !== -1 ? String(row[colIsHeader] || '').trim().toLowerCase() : '';
    const rawCat = colCategory !== -1 ? String(row[colCategory] || '').trim() : '';
    const rawType = colType !== -1 ? String(row[colType] || '').trim() : '';
    const rawBal = colBalance !== -1 ? String(row[colBalance] || '').trim() : '';
    const rawCurr = colCurrency !== -1 ? String(row[colCurrency] || '').trim() : 'IDR';
    const rawInitBal = colInitialBal !== -1 ? row[colInitialBal] : 0;
    const rawDesc = colDesc !== -1 ? String(row[colDesc] || '').trim() : '';

    // Convert initial balance to number
    let parsedInitialBalance = 0;
    if (typeof rawInitBal === 'number') {
      parsedInitialBalance = isNaN(rawInitBal) ? 0 : rawInitBal;
    } else if (typeof rawInitBal === 'string') {
      const cleanNum = rawInitBal.replace(/[^\d.-]/g, '');
      parsedInitialBalance = parseFloat(cleanNum) || 0;
    }

    // Determine Category & Subcategory
    const { category, subcategory } = normalizeCategory(rawCat || cleanCode);

    // Determine Normal Balance
    const normalBalance = normalizeNormalBalance(rawBal, category, rawName);

    // Determine Header Flag
    let isHeader = false;
    if (rawIsHeader === 'ya' || rawIsHeader === 'yes' || rawIsHeader === 'y' || rawIsHeader === 'true' || rawIsHeader === '1' || rawIsHeader === 'header') {
      isHeader = true;
    } else if (rawIsHeader === 'tidak' || rawIsHeader === 'no' || rawIsHeader === 'n' || rawIsHeader === 'false' || rawIsHeader === '0') {
      isHeader = false;
    } else {
      // Auto detection
      isHeader =
        cleanCode.endsWith('000') ||
        cleanCode.endsWith('00') ||
        rawType.toLowerCase().includes('header') ||
        rawType.toLowerCase().includes('induk') ||
        referencedParentCodes.has(cleanCode.toLowerCase()) ||
        (!cleanParent && (rawName.toLowerCase().startsWith('header') || cleanCode.length <= 3));
    }

    // Determine isCashBank
    const lowerType = rawType.toLowerCase();
    const lowerName = rawName.toLowerCase();
    const isCashBank = !isHeader && (
      lowerType.includes('kas') ||
      lowerType.includes('bank') ||
      lowerName.includes('kas') ||
      lowerName.includes('bank') ||
      lowerName.includes('dana') ||
      lowerName.includes('ovo') ||
      lowerName.includes('shopee') ||
      lowerName.includes('gopay') ||
      lowerName.includes('bsi') ||
      lowerName.includes('muamalat') ||
      lowerName.includes('bmri') ||
      lowerName.includes('bca') ||
      lowerName.includes('bri')
    );

    // Header accounts always have 0 initial balance as they aggregate child accounts
    if (isHeader) {
      parsedInitialBalance = 0;
    }

    // Validation Status
    let validationStatus: 'VALID' | 'WARNING' | 'ERROR' = 'VALID';
    let validationMessage = '';

    if (!cleanCode) {
      validationStatus = 'ERROR';
      validationMessage = 'Kode Akun tidak boleh kosong.';
    } else if (!rawName) {
      validationStatus = 'ERROR';
      validationMessage = 'Nama Akun tidak boleh kosong.';
    } else if (seenCodes.has(cleanCode.toLowerCase())) {
      validationStatus = 'ERROR';
      validationMessage = `Kode akun ganda/duplikat dalam file (${cleanCode}).`;
    } else {
      const isExisting = existingCodeMap.has(cleanCode.toLowerCase());
      if (isExisting) {
        validationStatus = 'WARNING';
        validationMessage = `Kode akun sudah terdaftar di database (${cleanCode}). Data akan diperbarui/disinkronkan.`;
      }
    }

    if (cleanCode) {
      seenCodes.add(cleanCode.toLowerCase());
    }

    parsedItems.push({
      code: cleanCode,
      name: rawName || 'Akun Tanpa Nama',
      parentCode: cleanParent || undefined,
      category,
      subcategory,
      accountType: isHeader ? 'Header / Induk' : (rawType || (isCashBank ? 'Kas/Bank' : category)),
      normalBalance,
      isCashBank,
      currency: rawCurr || 'IDR',
      isHeader,
      initialBalance: parsedInitialBalance,
      description: rawDesc || (isHeader ? 'Akun Induk / Header (Saldo dihitung otomatis dari akun anak)' : ''),
      validationStatus,
      validationMessage,
      isExisting: existingCodeMap.has(cleanCode.toLowerCase()),
    });
  }

  const validCount = parsedItems.filter((i) => i.validationStatus === 'VALID').length;
  const warningCount = parsedItems.filter((i) => i.validationStatus === 'WARNING').length;
  const errorCount = parsedItems.filter((i) => i.validationStatus === 'ERROR').length;

  return {
    items: parsedItems,
    validCount,
    warningCount,
    errorCount,
  };
}
