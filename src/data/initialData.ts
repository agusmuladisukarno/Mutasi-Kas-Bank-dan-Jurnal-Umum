import { Account, Transaction } from '../types';

export const INITIAL_ACCOUNTS: Account[] = [
  // 1. ASET - KAS & BANK / ASET LANCAR
  { id: 'acc-1100', code: '1-1100', name: 'Setara Kas Bank', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Akun Kas dan Setara Kas' },
  { id: 'acc-1111', code: '1-1111', name: 'Dana', parentCode: '1-1100', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', initialBalance: 0, description: 'Dompet Digital Dana Yayasan' },
  { id: 'acc-1122', code: '1-1122', name: 'Ovo', parentCode: '1-1100', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', initialBalance: 0, description: 'Dompet Digital Ovo Yayasan' },
  { id: 'acc-1133', code: '1-1133', name: 'Shoopepay', parentCode: '1-1100', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', initialBalance: 0, description: 'Dompet Digital ShopeePay' },
  { id: 'acc-1144', code: '1-1144', name: 'Kas On Hand', parentCode: '1-1100', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', initialBalance: 0, description: 'Kas Tunai di Brankas / Kantor' },
  { id: 'acc-1155', code: '1-1155', name: 'BSI', parentCode: '1-1100', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', initialBalance: 0, description: 'Rekening Operasional Bank Syariah Indonesia (BSI)' },
  { id: 'acc-1166', code: '1-1166', name: 'Muamalat', parentCode: '1-1100', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', initialBalance: 0, description: 'Rekening Operasional Bank Muamalat' },
  { id: 'acc-1177', code: '1-1177', name: 'BMRI', parentCode: '1-1100', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Kas/Bank', normalBalance: 'DEBIT', isCashBank: true, currency: 'IDR', initialBalance: 0, description: 'Rekening Bank Mandiri (BMRI)' },
  { id: 'acc-1210', code: '1-1210', name: 'Piutang', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Akun Piutang', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Piutang Program / Anggota' },
  { id: 'acc-1310', code: '1-1310', name: 'Persediaan Barang', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Persediaan', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Persediaan Barang Bantuan / Logistik' },
  { id: 'acc-1410', code: '1-1410', name: 'Biaya Dibayar Dimuka', category: 'ASET', subcategory: 'ASET_LANCAR', accountType: 'Aktiva Lancar lainnya', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Uang Muka & Biaya Dibayar di Muka' },

  // ASET TETAP & INVENTARIS
  { id: 'acc-2000', code: '1-2000', name: 'Aset Tetap', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Aktiva Tetap', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Aset Tetap Yayasan' },
  { id: 'acc-2001', code: '1-2001', name: 'Tanah', parentCode: '1-2000', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Aktiva Tetap', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Tanah Wakaf & Hak Milik Yayasan' },
  { id: 'acc-2011', code: '1-2011', name: 'Gedung dan Bangunan', parentCode: '1-2000', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Aktiva Tetap', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Gedung Pusat Operasional & Asrama' },
  { id: 'acc-2022', code: '1-2022', name: 'Kendaraan Operasional', parentCode: '1-2000', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Aktiva Tetap', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Mobil Ambulans & Mobil Layanan' },
  { id: 'acc-2032', code: '1-2032', name: 'Peralatan Kantor & Inventaris', parentCode: '1-2000', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Aktiva Tetap', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Komputer, Meja, Kursi, & Perangkat Elektronik' },

  // AKUMULASI PENYUSUTAN (KONTRA ASET)
  { id: 'acc-3000', code: '1-3000', name: 'Akumulasi Penyusutan', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Akumulasi Penyusutan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Akumulasi Penyusutan Aset Tetap' },
  { id: 'acc-3011', code: '1-3011', name: 'Akumulasi Penyusutan Gedung', parentCode: '1-3000', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Akumulasi Penyusutan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Penyusutan Gedung dan Bangunan' },
  { id: 'acc-3022', code: '1-3022', name: 'Akumulasi Penyusutan Kendaraan', parentCode: '1-3000', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Akumulasi Penyusutan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Penyusutan Kendaraan Operasional' },
  { id: 'acc-3033', code: '1-3033', name: 'Akumulasi Penyusutan Peralatan', parentCode: '1-3000', category: 'ASET', subcategory: 'ASET_TETAP', accountType: 'Akumulasi Penyusutan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Penyusutan Peralatan Kantor' },

  // 2. LIABILITAS / KEWAJIBAN
  { id: 'acc-21110', code: '2-1110', name: 'Utang Usaha', category: 'KEWAJIBAN', subcategory: 'UTANG_LANCAR', accountType: 'Akun Hutang', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Kewajiban kepada Pemasok / Vendor' },
  { id: 'acc-21210', code: '2-1210', name: 'Utang Biaya', category: 'KEWAJIBAN', subcategory: 'UTANG_LANCAR', accountType: 'Hutang lancar lainnya', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Biaya Terutang / Akrual Belum Dibayar' },
  { id: 'acc-21310', code: '2-1310', name: 'Dana Program yang Belum Dijalankan', category: 'KEWAJIBAN', subcategory: 'UTANG_LANCAR', accountType: 'Hutang lancar lainnya', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Penerimaan Donasi Bersyarat / Ditangguhkan' },
  { id: 'acc-21410', code: '2-1410', name: 'Utang Pajak', category: 'KEWAJIBAN', subcategory: 'UTANG_LANCAR', accountType: 'Hutang lancar lainnya', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Kewajiban PPh 21 / PPh 23 / Pajak Lainnya' },
  { id: 'acc-22110', code: '2-2110', name: 'Utang Lembaga Pembiayaan', parentCode: '2-2000', category: 'KEWAJIBAN', subcategory: 'UTANG_JANGKA_PANJANG', accountType: 'Hutang Jangka Panjang', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Pinjaman Jangka Panjang Bank / Lembaga Keuangan' },

  // 3. EKUITAS / ASET NETO (STANDAR ISAK 35 / PSAK 45)
  { id: 'acc-30000', code: '3-0000', name: 'Aset Neto', category: 'EKUITAS', subcategory: 'MODAL', accountType: 'Ekuitas', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Aset Neto Organisasi Nirlaba' },
  { id: 'acc-31000', code: '3-1000', name: 'Aset Neto Tidak Terikat', parentCode: '3-0000', category: 'EKUITAS', subcategory: 'MODAL', accountType: 'Ekuitas', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Kelompok Aset Neto Tanpa Pembatasan Donor' },
  { id: 'acc-31110', code: '3-1110', name: 'Saldo Aset Neto Tidak Terikat (Saldo Awal)', parentCode: '3-1000', category: 'EKUITAS', subcategory: 'MODAL', accountType: 'Ekuitas', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Saldo Awal Aset Neto Bebas / Tidak Terikat' },
  { id: 'acc-31120', code: '3-1120', name: 'Surplus / Defisit Tahun Berjalan (Tidak Terikat)', parentCode: '3-1000', category: 'EKUITAS', subcategory: 'MODAL', accountType: 'Ekuitas', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Akumulasi Hasil Aktivitas Operasional Berjalan' },
  { id: 'acc-32000', code: '3-2000', name: 'Aset Neto Terikat', parentCode: '3-0000', category: 'EKUITAS', subcategory: 'MODAL', accountType: 'Ekuitas', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Kelompok Aset Neto Dengan Pembatasan Donor' },
  { id: 'acc-32110', code: '3-2110', name: 'Aset Neto Terikat Temporer', parentCode: '3-2000', category: 'EKUITAS', subcategory: 'MODAL', accountType: 'Ekuitas', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Terikat Pembatasan Waktu / Program Tertentu' },
  { id: 'acc-32210', code: '3-2210', name: 'Aset Neto Terikat Permanen', parentCode: '3-2000', category: 'EKUITAS', subcategory: 'MODAL', accountType: 'Ekuitas', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Wakaf Dana Abadi / Pokok Terikat Selamanya' },

  // 4. PENDAPATAN / PENERIMAAN NIRLABA
  { id: 'acc-41000', code: '4-1000', name: 'Penerimaan Tidak Terikat', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Penerimaan Bebas / Tanpa Syarat' },
  { id: 'acc-41110', code: '4-1110', name: 'Hibah Sumbangan dan Donasi Tidak Terikat', parentCode: '4-1000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Donasi Umum Masyarakat & CSR Tanpa Syarat Khusus' },
  { id: 'acc-41120', code: '4-1120', name: 'Zakat Infaq Shadaqah', parentCode: '4-1000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Penerimaan Dana ZIS' },
  { id: 'acc-41130', code: '4-1130', name: 'Iuran Anggota & Perkumpulan', parentCode: '4-1000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Iuran Wajib / Sukarela Pengurus & Anggota' },
  { id: 'acc-41140', code: '4-1140', name: 'Pendapatan Jasa Layanan & Unit Usaha Nirlaba', parentCode: '4-1000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Hasil Layanan Pelatihan, Konsultasi, & Unit Usaha Sosial' },
  { id: 'acc-42000', code: '4-2000', name: 'Penerimaan Terikat', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Penerimaan Bersyarat / Peruntukan Khusus' },
  { id: 'acc-42110', code: '4-2110', name: 'Hibah Sumbangan dan Donasi Terikat', parentCode: '4-2000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Donasi Program Spesifik Tertentu' },
  { id: 'acc-42210', code: '4-2210', name: 'Penerimaan Donasi Pembangunan Gedung dan Aset Tetap', parentCode: '4-2000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN', accountType: 'Pendapatan', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Donasi Khusus Pembangunan Fisik / Sarana' },

  // 5. BEBAN FUNGSIONAL NIRLABA
  { id: 'acc-50000', code: '5-0000', name: 'Beban', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Beban Operasional Fungsional' },
  { id: 'acc-51000', code: '5-1000', name: 'Beban Program Utama', parentCode: '5-0000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Beban Penyaluran & Pelaksanaan Program' },
  { id: 'acc-51110', code: '5-1110', name: 'Beban Pelaksanaan Kegiatan Program', parentCode: '5-1000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Biaya Lapangan, Konsumsi, Transportasi Relawan, dll.' },
  { id: 'acc-51120', code: '5-1120', name: 'Beban Penyaluran Bantuan Sosial', parentCode: '5-1000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Bantuan Sembako, Beasiswa, & Santunan Mustahik' },
  { id: 'acc-51130', code: '5-1130', name: 'Beban Honorarium Gaji Program', parentCode: '5-1000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Honor Fasilitator, Instruktur, & Staf Lapangan Program' },

  { id: 'acc-52000', code: '5-2000', name: 'Beban Administrasi Dan Umum', parentCode: '5-0000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Beban Tata Kelola & Kantor' },
  { id: 'acc-52110', code: '5-2110', name: 'Beban Gaji Karyawan & Pimpinan Kantor', parentCode: '5-2000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Gaji Pokok & Tunjangan Pengurus / Staf Manajemen' },
  { id: 'acc-52210', code: '5-2210', name: 'Beban Sewa Kantor, Listrik, Air, & Internet', parentCode: '5-2000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Sewa Gedung & Utilitas Rutin Kantor' },
  { id: 'acc-52310', code: '5-2310', name: 'Beban Perlengkapan Kantor', parentCode: '5-2000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'ATK, Kertas, Tinta, & Bahan Habis Pakai' },
  { id: 'acc-52410', code: '5-2410', name: 'Beban Penyusutan Aset Tetap', parentCode: '5-2000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Alokasi Penyusutan Gedung, Kendaraan, & Inventaris' },
  { id: 'acc-52510', code: '5-2510', name: 'Beban Pemeliharaan & Perbaikan', parentCode: '5-2000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Servis Mobil Operasional, AC, & Renovasi Ringan' },

  { id: 'acc-53000', code: '5-3000', name: 'Beban Penggalangan Dana', parentCode: '5-0000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Beban Fundraising' },
  { id: 'acc-53110', code: '5-3110', name: 'Beban Kampanye & Promosi Donasi', parentCode: '5-3000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Iklan Media Sosial, Brosur, & Digital Marketing Donasi' },
  { id: 'acc-53210', code: '5-3210', name: 'Beban Event Penggalangan Dana', parentCode: '5-3000', category: 'BEBAN', subcategory: 'BEBAN', accountType: 'Beban', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Biaya Sewa Booth, Panggung, & Kegiatan Amal' },

  // 6. BEBAN LAINNYA (NON-OPERASIONAL)
  { id: 'acc-60000', code: '6-0000', name: 'Beban Lainnya', category: 'BEBAN', subcategory: 'BEBAN_LAINNYA', accountType: 'Beban Lainnya', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Beban Non-Operasional' },
  { id: 'acc-60011', code: '6-0011', name: 'Beban Admin Bank', parentCode: '6-0000', category: 'BEBAN', subcategory: 'BEBAN_LAINNYA', accountType: 'Beban Lainnya', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Biaya Administrasi & Transfer Antar Bank' },
  { id: 'acc-60012', code: '6-0012', name: 'Beban Pajak Basil/Bunga Bank', parentCode: '6-0000', category: 'BEBAN', subcategory: 'BEBAN_LAINNYA', accountType: 'Beban Lainnya', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Pajak Atas Bagi Hasil / Bunga Rekening Bank' },
  { id: 'acc-60013', code: '6-0013', name: 'Beban Lain Non Operasional', parentCode: '6-0000', category: 'BEBAN', subcategory: 'BEBAN_LAINNYA', accountType: 'Beban Lainnya', normalBalance: 'DEBIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Pengeluaran Non-Operasional Lainnya' },

  // 7. PENERIMAAN LAINNYA (NON-OPERASIONAL)
  { id: 'acc-70000', code: '7-0000', name: 'Penerimaan Lainnya', category: 'PENDAPATAN', subcategory: 'PENDAPATAN_LAINNYA', accountType: 'Penerimaan Lainnya', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', isHeader: true, initialBalance: 0, description: 'Header Pendapatan Non-Operasional' },
  { id: 'acc-70011', code: '7-0011', name: 'Penerimaan Basil/Bunga Bank', parentCode: '7-0000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN_LAINNYA', accountType: 'Penerimaan Lainnya', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Bagi Hasil / Jasa Giro Rekening Bank' },
  { id: 'acc-70012', code: '7-0012', name: 'Penerimaan Lain Non Operasional', parentCode: '7-0000', category: 'PENDAPATAN', subcategory: 'PENDAPATAN_LAINNYA', accountType: 'Penerimaan Lainnya', normalBalance: 'KREDIT', isCashBank: false, currency: 'IDR', initialBalance: 0, description: 'Laba Pelepasan Aset & Penerimaan Non-Rutin Lainnya' },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'trx-001',
    transactionNo: 'KM-2026-0801',
    date: '2026-08-01',
    type: 'KAS_MASUK',
    description: 'Penerimaan Donasi & Sumbangan Umum Masyarakat via Bank BSI',
    contact: 'Donatur Peduli Bersama',
    mainAccountId: 'acc-1155', // BSI
    allocations: [
      {
        id: 'alloc-1',
        accountId: 'acc-41110', // Hibah Sumbangan dan Donasi Tidak Terikat
        amount: 25000000,
        description: 'Donasi Program Sosial Kemanusiaan',
      },
    ],
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'trx-002',
    transactionNo: 'KM-2026-0802',
    date: '2026-08-02',
    type: 'KAS_MASUK',
    description: 'Penerimaan Pembayaran Zakat, Infaq & Shadaqah (ZIS) via Bank Muamalat',
    contact: 'Muzakki Komunitas Al-Ikhlas',
    mainAccountId: 'acc-1166', // Muamalat
    allocations: [
      {
        id: 'alloc-2',
        accountId: 'acc-41120', // Zakat Infaq Shadaqah
        amount: 15000000,
        description: 'Zakat Maal & Infaq Bulanan',
      },
    ],
    createdAt: '2026-08-02T10:30:00.000Z',
    updatedAt: '2026-08-02T10:30:00.000Z',
  },
  {
    id: 'trx-003',
    transactionNo: 'KK-2026-0803',
    date: '2026-08-03',
    type: 'KAS_KELUAR',
    description: 'Penyaluran Bantuan Sosial Paket Sembako & Santunan Yatim Dhuafa',
    contact: 'Warga Binaan & Dhuafa',
    mainAccountId: 'acc-1155', // BSI
    allocations: [
      {
        id: 'alloc-3',
        accountId: 'acc-51120', // Beban Penyaluran Bantuan Sosial
        amount: 12500000,
        description: '100 Paket Sembako & Uang Saku Santunan',
      },
    ],
    createdAt: '2026-08-03T11:15:00.000Z',
    updatedAt: '2026-08-03T11:15:00.000Z',
  },
  {
    id: 'trx-004',
    transactionNo: 'TRF-2026-0804',
    date: '2026-08-04',
    type: 'TRANSFER',
    description: 'Pencairan Kas Tunai Operasional dari Rekening BMRI ke Kas On Hand',
    fromAccountId: 'acc-1177', // BMRI
    toAccountId: 'acc-1144',   // Kas On Hand
    transferAmount: 5000000,
    adminFeeAmount: 6500,
    adminFeeAccountId: 'acc-60011', // Beban Admin Bank
    createdAt: '2026-08-04T14:00:00.000Z',
    updatedAt: '2026-08-04T14:00:00.000Z',
  },
  {
    id: 'trx-005',
    transactionNo: 'KK-2026-0805',
    date: '2026-08-05',
    type: 'KAS_KELUAR',
    description: 'Pembayaran Tagihan Listrik PLN, Air PDAM, dan Internet Kantor',
    contact: 'PLN & IndiHome',
    mainAccountId: 'acc-1144', // Kas On Hand
    allocations: [
      {
        id: 'alloc-4',
        accountId: 'acc-52210', // Beban Sewa Kantor, Listrik, Air, & Internet
        amount: 1750000,
        description: 'Token Listrik & WiFi Kantor Yayasan',
      },
    ],
    createdAt: '2026-08-05T15:20:00.000Z',
    updatedAt: '2026-08-05T15:20:00.000Z',
  },
  {
    id: 'trx-006',
    transactionNo: 'JU-2026-0806',
    date: '2026-08-06',
    type: 'JURNAL_UMUM',
    description: 'Pengadaan Laptop & Proyektor Baru untuk Program Edukasi secara Kredit',
    journalLines: [
      {
        id: 'line-1',
        accountId: 'acc-2032', // Peralatan Kantor & Inventaris
        debit: 8500000,
        credit: 0,
        memo: '2 Unit Laptop & Proyektor Pelatihan',
      },
      {
        id: 'line-2',
        accountId: 'acc-21110', // Utang Usaha
        debit: 0,
        credit: 8500000,
        memo: 'Tempo Pembayaran 30 Hari ke Toko Elektronik',
      },
    ],
    createdAt: '2026-08-06T16:00:00.000Z',
    updatedAt: '2026-08-06T16:00:00.000Z',
  },
];
