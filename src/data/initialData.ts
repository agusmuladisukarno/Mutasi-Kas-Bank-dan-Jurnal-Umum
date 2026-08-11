import { Account, Transaction } from '../types';

export const INITIAL_ACCOUNTS: Account[] = [
  // ASET
  { id: 'acc-101', code: '1-1001', name: 'Kas Utama', category: 'ASET', normalBalance: 'DEBIT', isCashBank: true, initialBalance: 10000000, description: 'Kas Tunai di Brankas' },
  { id: 'acc-102', code: '1-1002', name: 'Bank BCA', category: 'ASET', normalBalance: 'DEBIT', isCashBank: true, initialBalance: 50000000, description: 'Rekening Operasional BCA' },
  { id: 'acc-103', code: '1-1003', name: 'Bank Mandiri', category: 'ASET', normalBalance: 'DEBIT', isCashBank: true, initialBalance: 25000000, description: 'Rekening Operasional Mandiri' },
  { id: 'acc-104', code: '1-1101', name: 'Piutang Usaha', category: 'ASET', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 8500000, description: 'Tagihan kepada Pelanggan' },
  { id: 'acc-105', code: '1-1201', name: 'Persediaan Barang', category: 'ASET', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 12000000, description: 'Stok Barang Dagangan' },
  { id: 'acc-106', code: '1-1301', name: 'Perlengkapan Kantor', category: 'ASET', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 2500000, description: 'Alat Tulis & Bahan Habis Pakai' },
  { id: 'acc-107', code: '1-2001', name: 'Peralatan Kantor', category: 'ASET', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 20000000, description: 'Komputer, Meja, Kursi Kantor' },
  { id: 'acc-108', code: '1-2002', name: 'Akum. Penyusutan Peralatan', category: 'ASET', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 2000000, description: 'Kontra Akun Penyusutan' },

  // KEWAJIBAN
  { id: 'acc-201', code: '2-1001', name: 'Utang Usaha', category: 'KEWAJIBAN', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 10000000, description: 'Utang Pemasok/Vendor' },
  { id: 'acc-202', code: '2-1002', name: 'Utang Gaji', category: 'KEWAJIBAN', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 0, description: 'Gaji Belum Dibayar' },
  { id: 'acc-203', code: '2-2001', name: 'Utang Bank Jangka Panjang', category: 'KEWAJIBAN', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 30000000, description: 'Pinjaman Kredit Bank' },

  // EKUITAS
  { id: 'acc-301', code: '3-1001', name: 'Modal Pemilik', category: 'EKUITAS', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 80000000, description: 'Setoran Modal Awal' },
  { id: 'acc-302', code: '3-1002', name: 'Prive Pemilik', category: 'EKUITAS', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 2000000, description: 'Penarikan Pribadi Pemilik' },
  { id: 'acc-303', code: '3-2001', name: 'Laba Ditahan', category: 'EKUITAS', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 6000000, description: 'Akumulasi Laba Periode Lalu' },

  // PENDAPATAN
  { id: 'acc-401', code: '4-1001', name: 'Pendapatan Jasa', category: 'PENDAPATAN', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 0, description: 'Hasil Penjualan Jasa' },
  { id: 'acc-402', code: '4-1002', name: 'Pendapatan Penjualan', category: 'PENDAPATAN', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 0, description: 'Hasil Penjualan Produk' },
  { id: 'acc-403', code: '4-2001', name: 'Pendapatan Bunga / Lainnya', category: 'PENDAPATAN', normalBalance: 'KREDIT', isCashBank: false, initialBalance: 0, description: 'Pendapatan Non-Operasional' },

  // BEBAN
  { id: 'acc-501', code: '5-1001', name: 'Beban Gaji & Upah', category: 'BEBAN', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 0, description: 'Gaji Karyawan' },
  { id: 'acc-502', code: '5-1002', name: 'Beban Sewa Tempat', category: 'BEBAN', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 0, description: 'Sewa Kantor / Ruko' },
  { id: 'acc-503', code: '5-1003', name: 'Beban Listrik, Air & Internet', category: 'BEBAN', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 0, description: 'Utilitas Bulanan' },
  { id: 'acc-504', code: '5-1004', name: 'Beban Administrasi Bank', category: 'BEBAN', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 0, description: 'Biaya Transfer & Admin' },
  { id: 'acc-505', code: '5-1005', name: 'Beban Pemasaran & Iklan', category: 'BEBAN', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 0, description: 'Iklan Media Sosial / Cetak' },
  { id: 'acc-599', code: '5-1099', name: 'Beban Operasional Lainnya', category: 'BEBAN', normalBalance: 'DEBIT', isCashBank: false, initialBalance: 0, description: 'Biaya Pengeluaran Rutin Lainnya' },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'trx-001',
    transactionNo: 'KM-2026-0801',
    date: '2026-08-01',
    type: 'KAS_MASUK',
    description: 'Penerimaan Pembayaran Jasa Konsultasi Web',
    contact: 'PT Sinar Mutiara',
    mainAccountId: 'acc-102', // Bank BCA
    allocations: [
      {
        id: 'alloc-1',
        accountId: 'acc-401', // Pendapatan Jasa
        amount: 15500000,
        description: 'Jasa Pembuatan Sistem Keuangan',
      },
    ],
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'trx-002',
    transactionNo: 'KK-2026-0802',
    date: '2026-08-02',
    type: 'KAS_KELUAR',
    description: 'Pembayaran Sewa Kantor Bulan Agustus 2026',
    contact: 'Bpk. Hendra (Pemilik Ruko)',
    mainAccountId: 'acc-102', // Bank BCA
    allocations: [
      {
        id: 'alloc-2',
        accountId: 'acc-502', // Beban Sewa Tempat
        amount: 5000000,
        description: 'Sewa Ruko Gedung A Lt.2',
      },
    ],
    createdAt: '2026-08-02T10:30:00.000Z',
    updatedAt: '2026-08-02T10:30:00.000Z',
  },
  {
    id: 'trx-003',
    transactionNo: 'TRF-2026-0803',
    date: '2026-08-03',
    type: 'TRANSFER',
    description: 'Penyetoran Kas Kecil dari Bank BCA ke Kas Utama',
    fromAccountId: 'acc-102', // Bank BCA
    toAccountId: 'acc-101',   // Kas Utama
    transferAmount: 3000000,
    adminFeeAmount: 6500,
    adminFeeAccountId: 'acc-504', // Beban Admin Bank
    createdAt: '2026-08-03T11:15:00.000Z',
    updatedAt: '2026-08-03T11:15:00.000Z',
  },
  {
    id: 'trx-004',
    transactionNo: 'JU-2026-0804',
    date: '2026-08-04',
    type: 'JURNAL_UMUM',
    description: 'Pembelian Laptop Baru Secara Kredit dari Vendor Computech',
    journalLines: [
      {
        id: 'line-1',
        accountId: 'acc-107', // Peralatan Kantor
        debit: 12000000,
        credit: 0,
        memo: 'Laptop Asus ROG M16',
      },
      {
        id: 'line-2',
        accountId: 'acc-201', // Utang Usaha
        debit: 0,
        credit: 12000000,
        memo: 'Tempo Pembayaran 30 Hari',
      },
    ],
    createdAt: '2026-08-04T14:00:00.000Z',
    updatedAt: '2026-08-04T14:00:00.000Z',
  },
  {
    id: 'trx-005',
    transactionNo: 'KM-2026-0805',
    date: '2026-08-05',
    type: 'KAS_MASUK',
    description: 'Pelunasan Sebagian Piutang dari Klien',
    contact: 'CV Kreatif Mandiri',
    mainAccountId: 'acc-103', // Bank Mandiri
    allocations: [
      {
        id: 'alloc-3',
        accountId: 'acc-104', // Piutang Usaha
        amount: 4500000,
        description: 'Pelunasan Invoice #089',
      },
    ],
    createdAt: '2026-08-05T15:20:00.000Z',
    updatedAt: '2026-08-05T15:20:00.000Z',
  },
  {
    id: 'trx-006',
    transactionNo: 'KK-2026-0806',
    date: '2026-08-06',
    type: 'KAS_KELUAR',
    description: 'Pembayaran Tagihan Listrik, WiFi, dan Air Kantor',
    contact: 'PLN / Telkom / PDAM',
    mainAccountId: 'acc-101', // Kas Utama
    allocations: [
      {
        id: 'alloc-4',
        accountId: 'acc-503', // Beban Listrik, Air & Internet
        amount: 1450000,
        description: 'Token PLN & WiFi IndiHome',
      },
    ],
    createdAt: '2026-08-06T09:45:00.000Z',
    updatedAt: '2026-08-06T09:45:00.000Z',
  },
];
