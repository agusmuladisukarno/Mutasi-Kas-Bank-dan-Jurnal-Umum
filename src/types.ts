export type AccountCategory = 'ASET' | 'KEWAJIBAN' | 'EKUITAS' | 'PENDAPATAN' | 'BEBAN';

export type AccountSubcategory =
  | 'ASET_LANCAR'
  | 'ASET_TETAP'
  | 'UTANG_LANCAR'
  | 'UTANG_JANGKA_PANJANG'
  | 'MODAL'
  | 'PENDAPATAN'
  | 'HPP'
  | 'BEBAN'
  | 'PENDAPATAN_LAINNYA'
  | 'BEBAN_LAINNYA';

export type NormalBalance = 'DEBIT' | 'KREDIT';

export interface Account {
  id: string;
  code: string;           // Kode Akun, e.g. "1-1100"
  name: string;           // Nama Akun, e.g. "Setara Kas Bank"
  parentCode?: string;    // Kode Akun Induk (opsional), e.g. "1-1100"
  category: AccountCategory;
  subcategory?: AccountSubcategory; // Subkategori / Klasifikasi Norma PSAK & ISAK 35
  accountType?: string;   // Tipe Akun / Jenis Akun, e.g. "Kas/Bank", "Akun Piutang", "Aktiva Tetap"
  normalBalance: NormalBalance;
  isCashBank: boolean;    // Flag whether this account is cash or bank
  currency?: string;      // Mata Uang, default "IDR"
  isHeader?: boolean;     // Apakah ini akun induk / header (non-transaksional)
  initialBalance: number; // Saldo Awal (debit positive, credit positive based on normal balance)
  description?: string;
  isSystem?: boolean;     // Protect system default accounts if needed
  isActive?: boolean;     // Status akun (true = Aktif, false = Nonaktif)
}

export type TransactionType = 'KAS_MASUK' | 'KAS_KELUAR' | 'TRANSFER' | 'JURNAL_UMUM';

export interface AllocationLine {
  id: string;
  accountId: string;
  amount: number;
  description?: string;
}

export interface JournalLine {
  id: string;
  accountId: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface Transaction {
  id: string;
  transactionNo: string;   // No. Bukti / Referensi
  date: string;            // YYYY-MM-DD
  type: TransactionType;
  description: string;
  contact?: string;        // Pihak ketiga / Diterima dari / Dibayar kepada

  // Specific fields for Kas Masuk / Kas Keluar
  mainAccountId?: string;  // Akun Kas/Bank untuk Kas Masuk (Debit) / Kas Keluar (Kredit)
  allocations?: AllocationLine[];

  // Specific fields for Transfer
  fromAccountId?: string;  // Kas/Bank Asal (Kredit)
  toAccountId?: string;    // Kas/Bank Tujuan (Debit)
  transferAmount?: number;
  adminFeeAmount?: number;
  adminFeeAccountId?: string; // e.g., Beban Administrasi Bank

  // Specific fields for Jurnal Umum
  journalLines?: JournalLine[];

  // Komentar & Review Management
  commentsDisabled?: boolean;       // Status kunci/nonaktifkan komentar oleh Administrator
  commentsDisabledBy?: string;     // Email Administrator yang menonaktifkan komentar
  commentsDisabledAt?: string;     // Tanggal penonaktifan komentar

  createdAt: string;
  updatedAt: string;
}

// Resulting journal posting entry generated automatically for every transaction
export interface PostedJournalEntry {
  transactionId: string;
  transactionNo: string;
  date: string;
  description: string;
  type: TransactionType;
  lines: JournalLine[];
}

export interface AccountBalance {
  accountId: string;
  accountCode: string;
  accountName: string;
  category: AccountCategory;
  normalBalance: NormalBalance;
  initialBalance: number;
  totalDebit: number;
  totalCredit: number;
  endingBalance: number;
}

export type DatabaseAccessRole = 'OWNER' | 'ADMIN' | 'VIEWER' | 'NONE';

export interface DatabaseMeta {
  id: string;
  name: string;           // Nama Database, e.g. "PT Utama", "Toko Cabang Surabaya"
  companyName?: string;    // Nama Perusahaan
  description?: string;    // Deskripsi / Catatan Perusahaan
  createdAt: string;
  updatedAt: string;
  isDefault?: boolean;
  ownerId?: string;        // ID / Email Pemilik Database
  ownerName?: string;      // Nama Tampilan Pemilik
  adminEmails?: string[];  // Daftar Email Administrator (Akses Penuh Kelola Transaksi, COA, & Komentar)
  viewerEmails?: string[]; // Daftar Email Penglihat (Akses Baca + Komentar Transaksi & Laporan Keuangan)
  viewerRoles?: Record<string, string>; // Pemetaan Email Penglihat ke Judul/Nama Peran Spesifik (e.g. { "auditor@gmail.com": "Auditor Independen" })

  // Cut Off Data / Tutup Buku / Penguncian Periode Transaksi
  cutOffDate?: string;     // YYYY-MM-DD (e.g. "2026-06-30")
  cutOffEnabled?: boolean; // Status Aktif/Nonaktif Proteksi Cut-Off Data
  cutOffNote?: string;     // Catatan/Keterangan Cut-off (e.g. "Tutup Buku Semester 1 Telah Diaudit KAP")
  cutOffUpdatedBy?: string; // Email / Nama User yang memperbarui Cut-Off
  cutOffUpdatedAt?: string; // Waktu update terakhir (ISO)

  // Trash / Soft Delete
  isDeleted?: boolean;     // Flag status keranjang sampah
  deletedAt?: string;      // Tanggal dimasukkan ke keranjang sampah (ISO)
  deletedByEmail?: string; // Email pengguna yang menghapus

  // Database-Specific Billing
  subscriptionActiveUntil?: string; // Tanggal aktif langganan database (ISO)
  subscriptionStatus?: 'ACTIVE' | 'EXPIRED' | 'TRIAL';
  linkedInvoiceId?: string; // ID invoice billing terkait
}

export interface DatabaseBackupPayload {
  meta: DatabaseMeta;
  accounts: Account[];
  transactions: Transaction[];
  version: string;
  exportedAt: string;
}

export interface ReportComment {
  id: string;
  databaseId?: string;
  reportType: 'neraca' | 'laba-rugi' | 'trial-balance' | 'buku-besar' | 'perubahan-modal' | 'daftar-coa' | 'umum';
  authorName: string;
  authorEmail?: string;
  authorRole?: string; // 'Mitra' | 'Anggota' | 'Dewan Pengawas' | 'Auditor Independen' | 'Manajer Keuangan' | 'Staff Akuntansi' | 'Pengurus Organisasi' | string
  content: string; // Maksimal 140 karakter
  createdAt: string;
  parentId?: string; // ID komentar induk jika merupakan balasan (reply)
  replyToAuthor?: string; // Nama penulis yang dibalas
  replyToEmail?: string; // Email penulis yang dibalas
}

export interface TransactionComment {
  id: string;
  databaseId?: string;
  transactionId: string;
  transactionNo: string;
  authorName: string;
  authorEmail?: string;
  authorRole?: string; // 'Mitra' | 'Anggota' | 'Dewan Pengawas' | 'Auditor Independen' | 'Manajer Keuangan' | 'Staff Akuntansi' | 'Pengurus Organisasi' | string
  content: string; // Maksimal 140 karakter
  createdAt: string;
  parentId?: string; // ID komentar induk jika merupakan balasan (reply)
  replyToAuthor?: string; // Nama penulis yang dibalas
  replyToEmail?: string; // Email penulis yang dibalas
}

export type NotificationType =
  | 'NEW_TRANSACTION_COMMENT'
  | 'NEW_REPORT_COMMENT'
  | 'TRANSACTION_REPLY'
  | 'REPORT_REPLY';

export interface AppNotification {
  id: string;
  type: NotificationType;
  databaseId: string;
  databaseName?: string;
  targetId: string; // transactionId or reportType ('neraca', 'laba-rugi', etc.)
  targetNo?: string; // transactionNo (e.g. 'KM-202608-001') or Report Name
  authorName: string;
  authorEmail?: string;
  authorRole?: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  
  // Specific for Reply pop-up
  parentId?: string;
  replyToAuthor?: string;
  replyToEmail?: string;
  isDirectReplyToMe?: boolean;
  parentCommentPreview?: string;
}


