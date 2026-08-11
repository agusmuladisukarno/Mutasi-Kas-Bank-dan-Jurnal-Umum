export type AccountCategory = 'ASET' | 'KEWAJIBAN' | 'EKUITAS' | 'PENDAPATAN' | 'BEBAN';

export type NormalBalance = 'DEBIT' | 'KREDIT';

export interface Account {
  id: string;
  code: string;           // Kode Akun, e.g. "1-1001"
  name: string;           // Nama Akun, e.g. "Kas Utama"
  category: AccountCategory;
  normalBalance: NormalBalance;
  isCashBank: boolean;    // Flag whether this account is cash or bank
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
}

export interface DatabaseBackupPayload {
  meta: DatabaseMeta;
  accounts: Account[];
  transactions: Transaction[];
  version: string;
  exportedAt: string;
}

