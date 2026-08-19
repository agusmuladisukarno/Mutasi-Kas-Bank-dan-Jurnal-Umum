import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  X,
  AlertCircle,
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Link2,
  ExternalLink,
  Lock,
} from 'lucide-react';
import {
  Account,
  AllocationLine,
  JournalLine,
  Transaction,
  TransactionType,
  DatabaseMeta,
} from '../types';
import { formatRupiah } from '../utils/accounting';
import { isTransactionLockedByCutOff } from '../utils/storage';
import { IndonesianNumericInput } from './common/IndonesianNumericInput';
import { SearchableAccountSelect } from './common/SearchableAccountSelect';

interface TransactionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>, editId?: string) => void;
  accounts: Account[];
  initialType: TransactionType;
  editingTransaction?: Transaction | null;
  databaseMeta?: DatabaseMeta | null;
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  accounts,
  initialType,
  editingTransaction,
  databaseMeta,
}) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [transactionNo, setTransactionNo] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');

  // Kas Masuk & Kas Keluar states
  const [mainAccountId, setMainAccountId] = useState('');
  const [allocations, setAllocations] = useState<AllocationLine[]>([]);

  // Transfer states
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [transferAmount, setTransferAmount] = useState<number>(0);
  const [adminFeeAmount, setAdminFeeAmount] = useState<number>(0);
  const [adminFeeAccountId, setAdminFeeAccountId] = useState('');

  // Jurnal Umum states
  const [journalLines, setJournalLines] = useState<JournalLine[]>([]);

  const [errorMsg, setErrorMsg] = useState('');

  // Filter active and non-header accounts (Header accounts cannot be used for transactions)
  const isAccountSelectable = (acc: Account) => {
    // Header accounts are strictly forbidden for transactions
    if (acc.isHeader === true) {
      return false;
    }
    if (acc.isActive === false) {
      if (
        acc.id === mainAccountId ||
        acc.id === fromAccountId ||
        acc.id === toAccountId ||
        acc.id === adminFeeAccountId ||
        allocations.some((a) => a.accountId === acc.id) ||
        journalLines.some((j) => j.accountId === acc.id)
      ) {
        return true;
      }
      return false;
    }
    return true;
  };

  // Cash/Bank Accounts Filter
  const cashBankAccounts = accounts.filter((acc) => acc.isCashBank && isAccountSelectable(acc));
  // Non Cash/Bank or All Accounts for allocations
  const allAccountsSorted = accounts.filter(isAccountSelectable).sort((a, b) => a.code.localeCompare(b.code));

  // Auto-generate reference number based on type
  const generateRefNo = (t: TransactionType) => {
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(100 + Math.random() * 900);
    switch (t) {
      case 'KAS_MASUK':
        return `KM-${todayStr}-${randomNum}`;
      case 'KAS_KELUAR':
        return `KK-${todayStr}-${randomNum}`;
      case 'TRANSFER':
        return `TRF-${todayStr}-${randomNum}`;
      case 'JURNAL_UMUM':
        return `JU-${todayStr}-${randomNum}`;
    }
  };

  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTransactionNo(editingTransaction.transactionNo);
      setDate(editingTransaction.date);
      setDescription(editingTransaction.description);
      setContact(editingTransaction.contact || '');

      setMainAccountId(editingTransaction.mainAccountId || '');
      setAllocations(editingTransaction.allocations || []);

      setFromAccountId(editingTransaction.fromAccountId || '');
      setToAccountId(editingTransaction.toAccountId || '');
      setTransferAmount(editingTransaction.transferAmount || 0);
      setAdminFeeAmount(editingTransaction.adminFeeAmount || 0);
      setAdminFeeAccountId(editingTransaction.adminFeeAccountId || '');

      setJournalLines(editingTransaction.journalLines || []);
    } else {
      setType(initialType);
      setTransactionNo(generateRefNo(initialType));
      setDate(new Date().toISOString().split('T')[0]);
      setDescription('');
      setContact('');

      // Default main account
      if (cashBankAccounts.length > 0) {
        setMainAccountId(cashBankAccounts[0].id);
        setFromAccountId(cashBankAccounts[0].id);
        setToAccountId(cashBankAccounts[1]?.id || cashBankAccounts[0].id);
      }

      // Default admin fee account (Beban Administrasi Bank)
      const adminAcc = accounts.find(
        (a) => a.code.includes('5-1004') || a.name.toLowerCase().includes('administrasi bank')
      );
      if (adminAcc) setAdminFeeAccountId(adminAcc.id);

      // Initial allocation line
      setAllocations([{ id: '1', accountId: '', amount: 0, description: '' }]);

      // Initial journal lines (minimum 2 lines: Debit & Credit)
      setJournalLines([
        { id: '1', accountId: '', debit: 0, credit: 0, memo: '' },
        { id: '2', accountId: '', debit: 0, credit: 0, memo: '' },
      ]);
    }
    setErrorMsg('');
  }, [isOpen, editingTransaction, initialType]);

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    if (!editingTransaction) {
      setTransactionNo(generateRefNo(newType));
    }
  };

  // Allocations Handlers
  const addAllocationLine = () => {
    setAllocations((prev) => [
      ...prev,
      { id: Date.now().toString(), accountId: '', amount: 0, description: '' },
    ]);
  };

  const removeAllocationLine = (id: string) => {
    if (allocations.length <= 1) return;
    setAllocations((prev) => prev.filter((a) => a.id !== id));
  };

  const updateAllocationField = (
    id: string,
    field: keyof AllocationLine,
    value: any
  ) => {
    setAllocations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  // Journal Lines Handlers
  const addJournalLine = () => {
    setJournalLines((prev) => [
      ...prev,
      { id: Date.now().toString(), accountId: '', debit: 0, credit: 0, memo: '' },
    ]);
  };

  const removeJournalLine = (id: string) => {
    if (journalLines.length <= 2) {
      setErrorMsg('Jurnal minimal harus terdiri dari 2 baris (Debit & Kredit)');
      return;
    }
    setJournalLines((prev) => prev.filter((l) => l.id !== id));
  };

  const updateJournalLineField = (
    id: string,
    field: keyof JournalLine,
    value: any
  ) => {
    setJournalLines((prev) =>
      prev.map((line) => {
        if (line.id === id) {
          const updated = { ...line, [field]: value };
          // If debit updated, reset credit if non-zero to keep line simple
          if (field === 'debit' && value > 0) updated.credit = 0;
          if (field === 'credit' && value > 0) updated.debit = 0;
          return updated;
        }
        return line;
      })
    );
  };

  // Calculations & Validations
  const isDateLocked = isTransactionLockedByCutOff(date, databaseMeta);
  const isOriginalLocked =
    editingTransaction?.date
      ? isTransactionLockedByCutOff(editingTransaction.date, databaseMeta)
      : false;
  const isFormLocked = isDateLocked || isOriginalLocked;

  const totalAllocations = allocations.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
  const totalJournalDebit = journalLines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const totalJournalCredit = journalLines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  const isJournalBalanced =
    totalJournalDebit > 0 && Math.abs(totalJournalDebit - totalJournalCredit) < 0.01;

  // Auto-balance helper function for Jurnal Umum
  const handleAutoBalance = () => {
    const diff = totalJournalDebit - totalJournalCredit;
    if (diff === 0 || journalLines.length === 0) return;

    // Adjust last line or add line to balance
    setJournalLines((prev) => {
      const updated = [...prev];
      const lastIndex = updated.length - 1;
      if (diff > 0) {
        // Debit is greater -> Add missing amount to Credit of last line
        updated[lastIndex] = {
          ...updated[lastIndex],
          credit: (updated[lastIndex].credit || 0) + diff,
          debit: 0,
        };
      } else {
        // Credit is greater -> Add missing amount to Debit of last line
        updated[lastIndex] = {
          ...updated[lastIndex],
          debit: (updated[lastIndex].debit || 0) + Math.abs(diff),
          credit: 0,
        };
      }
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!transactionNo.trim()) {
      setErrorMsg('No. Referensi / Bukti wajib diisi');
      return;
    }

    if (!date) {
      setErrorMsg('Tanggal transaksi wajib dipilih');
      return;
    }

    if (!description.trim()) {
      setErrorMsg('Deskripsi / Keterangan transaksi wajib diisi');
      return;
    }

    // Cut-Off Date Check (Batas Kunci Transaksi)
    if (isTransactionLockedByCutOff(date, databaseMeta)) {
      const cutOffFormatted = databaseMeta?.cutOffDate
        ? new Date(databaseMeta.cutOffDate).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : databaseMeta?.cutOffDate;
      setErrorMsg(
        `Periode transaksi terkunci oleh Tanggal Cut-Off Data (${cutOffFormatted}). Transaksi pada atau sebelum tanggal ini tidak dapat ditambah atau diubah demi menjaga integritas data keuangan.`
      );
      return;
    }

    // If editing, also ensure the original transaction was not in a locked period
    if (
      editingTransaction?.date &&
      isTransactionLockedByCutOff(editingTransaction.date, databaseMeta)
    ) {
      setErrorMsg(
        `Transaksi asli (${editingTransaction.transactionNo}) berada pada periode terkunci Cut-Off Data dan tidak dapat diubah.`
      );
      return;
    }

    // Explicit validation: Header accounts cannot be used for any transaction
    const getAccountById = (id?: string) => accounts.find((a) => a.id === id);
    if (mainAccountId && getAccountById(mainAccountId)?.isHeader) {
      setErrorMsg(`Akun '${getAccountById(mainAccountId)?.name}' adalah Akun Induk (Header) dan tidak dapat dipakai untuk transaksi.`);
      return;
    }
    if (fromAccountId && getAccountById(fromAccountId)?.isHeader) {
      setErrorMsg(`Akun Asal '${getAccountById(fromAccountId)?.name}' adalah Akun Induk (Header) dan tidak dapat dipakai untuk transaksi.`);
      return;
    }
    if (toAccountId && getAccountById(toAccountId)?.isHeader) {
      setErrorMsg(`Akun Tujuan '${getAccountById(toAccountId)?.name}' adalah Akun Induk (Header) dan tidak dapat dipakai untuk transaksi.`);
      return;
    }
    if (adminFeeAccountId && getAccountById(adminFeeAccountId)?.isHeader) {
      setErrorMsg(`Akun Admin Fee '${getAccountById(adminFeeAccountId)?.name}' adalah Akun Induk (Header) dan tidak dapat dipakai untuk transaksi.`);
      return;
    }
    for (const alloc of allocations) {
      if (alloc.accountId && getAccountById(alloc.accountId)?.isHeader) {
        setErrorMsg(`Akun '${getAccountById(alloc.accountId)?.name}' pada alokasi adalah Akun Induk (Header) dan tidak dapat dipakai untuk transaksi.`);
        return;
      }
    }
    for (const line of journalLines) {
      if (line.accountId && getAccountById(line.accountId)?.isHeader) {
        setErrorMsg(`Akun '${getAccountById(line.accountId)?.name}' pada baris jurnal adalah Akun Induk (Header) dan tidak dapat dipakai untuk transaksi.`);
        return;
      }
    }

    if (type === 'KAS_MASUK' || type === 'KAS_KELUAR') {
      if (!mainAccountId) {
        setErrorMsg('Pilih Rekening Kas/Bank terlebih dahulu');
        return;
      }
      if (allocations.length === 0) {
        setErrorMsg('Tambahkan minimal 1 rincian akun alokasi');
        return;
      }
      for (const alloc of allocations) {
        if (!alloc.accountId) {
          setErrorMsg('Semua baris rincian alokasi wajib memilih akun lawan!');
          return;
        }
        if (alloc.amount <= 0) {
          setErrorMsg('Nominal rincian alokasi harus lebih besar dari Rp 0');
          return;
        }
      }
    } else if (type === 'TRANSFER') {
      if (!fromAccountId || !toAccountId) {
        setErrorMsg('Pilih Rekening Kas/Bank Asal dan Tujuan');
        return;
      }
      if (fromAccountId === toAccountId) {
        setErrorMsg('Rekening Kas/Bank Asal dan Tujuan tidak boleh sama');
        return;
      }
      if (transferAmount <= 0) {
        setErrorMsg('Nominal transfer harus lebih besar dari Rp 0');
        return;
      }
      if (adminFeeAmount > 0 && !adminFeeAccountId) {
        setErrorMsg('Pilih Akun Beban Admin Bank jika ada biaya transfer');
        return;
      }
    } else if (type === 'JURNAL_UMUM') {
      if (journalLines.length < 2) {
        setErrorMsg('Jurnal umum minimal memiliki 2 baris postingan (Debit & Kredit)');
        return;
      }
      for (const line of journalLines) {
        if (!line.accountId) {
          setErrorMsg('Semua baris jurnal wajib memilih akun!');
          return;
        }
        if (line.debit === 0 && line.credit === 0) {
          setErrorMsg('Setiap baris jurnal harus diisi nominal Debit atau Kredit');
          return;
        }
      }
      if (totalJournalDebit <= 0) {
        setErrorMsg('Total nominal transaksi jurnal umum harus lebih besar dari Rp 0');
        return;
      }
      if (!isJournalBalanced) {
        const diff = Math.abs(totalJournalDebit - totalJournalCredit);
        setErrorMsg(
          `Jurnal Umum TIDAK SEIMBANG! Total Debit (${formatRupiah(
            totalJournalDebit
          )}) harus sama persis dengan Total Kredit (${formatRupiah(
            totalJournalCredit
          )}). Terdapat selisih ${formatRupiah(diff)}.`
        );
        return;
      }
    }

    onSubmit(
      {
        transactionNo: transactionNo.trim(),
        date,
        type,
        description: description.trim(),
        contact: contact.trim() || undefined,
        mainAccountId: mainAccountId || undefined,
        allocations: type === 'KAS_MASUK' || type === 'KAS_KELUAR' ? allocations : undefined,
        fromAccountId: type === 'TRANSFER' ? fromAccountId : undefined,
        toAccountId: type === 'TRANSFER' ? toAccountId : undefined,
        transferAmount: type === 'TRANSFER' ? transferAmount : undefined,
        adminFeeAmount: type === 'TRANSFER' ? adminFeeAmount : undefined,
        adminFeeAccountId: type === 'TRANSFER' ? adminFeeAccountId : undefined,
        journalLines: type === 'JURNAL_UMUM' ? journalLines : undefined,
      },
      editingTransaction?.id
    );

    onClose();
  };

  if (!isOpen) return null;

  const getTypeMeta = () => {
    switch (type) {
      case 'KAS_MASUK':
        return {
          title: editingTransaction ? 'Edit Transaksi Kas Masuk' : 'Input Transaksi Kas Masuk',
          subtitle: 'Penerimaan Dana Kas / Bank',
          icon: PlusCircle,
          iconColor: 'text-emerald-400',
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
          submitBtn: 'bg-emerald-600 hover:bg-emerald-500',
        };
      case 'KAS_KELUAR':
        return {
          title: editingTransaction ? 'Edit Transaksi Kas Keluar' : 'Input Transaksi Kas Keluar',
          subtitle: 'Pengeluaran Dana Kas / Bank',
          icon: MinusCircle,
          iconColor: 'text-rose-400',
          badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
          submitBtn: 'bg-rose-600 hover:bg-rose-500',
        };
      case 'TRANSFER':
        return {
          title: editingTransaction ? 'Edit Transaksi Transfer Kas/Bank' : 'Input Transaksi Transfer Kas/Bank',
          subtitle: 'Mutasi Pemindahan Dana Antar Rekening',
          icon: ArrowLeftRight,
          iconColor: 'text-indigo-400',
          badgeBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
          submitBtn: 'bg-indigo-600 hover:bg-indigo-500',
        };
      case 'JURNAL_UMUM':
        return {
          title: editingTransaction ? 'Edit Transaksi Jurnal Umum' : 'Input Transaksi Jurnal Umum',
          subtitle: 'Entri Jurnal Multi-Baris (Debit & Kredit)',
          icon: BookOpen,
          iconColor: 'text-amber-400',
          badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          submitBtn: 'bg-amber-600 hover:bg-amber-500',
        };
    }
  };

  const currentMeta = getTypeMeta();
  const IconComponent = currentMeta.icon;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-2xl w-full text-white shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-xl border border-slate-700">
              <IconComponent className={`w-5 h-5 ${currentMeta.iconColor}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  {currentMeta.title}
                </h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${currentMeta.badgeBg}`}>
                  {currentMeta.subtitle}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-lg text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Cut-Off Lock Alert Banner */}
          {isFormLocked && (
            <div className="p-3 bg-amber-950/80 border border-amber-500/60 rounded-xl text-amber-200 text-xs flex items-start gap-2.5 shadow-md animate-in fade-in">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-300 font-bold block mb-0.5">
                  Periode Transaksi Terkunci (Cut-Off Data: {databaseMeta?.cutOffDate})
                </strong>
                <p className="leading-relaxed text-amber-200/90 text-[11px]">
                  Tanggal transaksi yang dipilih ({date}) berada pada atau sebelum Tanggal Cut-Off Data.
                  Transaksi dalam periode ini dilindungi dan tidak dapat disimpan, ditambah, atau diubah.
                </p>
              </div>
            </div>
          )}

          {/* Common Header Fields (Baris 1: No. Bukti & Tanggal) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                No. Referensi / Bukti <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={transactionNo}
                onChange={(e) => setTransactionNo(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tanggal Transaksi <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          {/* Baris 2 (Tepat di bawah No. Referensi / Bukti): Rekening Kas/Bank & Kontak sesuai Modul */}
          {(type === 'KAS_MASUK' || type === 'KAS_KELUAR') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {type === 'KAS_MASUK'
                    ? 'Rekening Kas/Bank Penerima (Debit)'
                    : 'Rekening Kas/Bank Sumber (Kredit)'}
                  <span className="text-rose-400">*</span>
                </label>
                <SearchableAccountSelect
                  accounts={cashBankAccounts}
                  value={mainAccountId}
                  onChange={setMainAccountId}
                  placeholder="-- Pilih / Cari Rekening Kas/Bank --"
                  required
                  size="md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {type === 'KAS_MASUK' ? 'Diterima Dari (Kontak)' : 'Dibayar Kepada (Kontak)'}
                </label>
                <input
                  type="text"
                  placeholder="Nama Pelanggan / Vendor / Pihak Ketiga"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          {/* TRANSFER: Rekening Asal & Tujuan di bawah No. Referensi */}
          {type === 'TRANSFER' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Dari Rekening Kas/Bank Asal (Kredit) <span className="text-rose-400">*</span>
                  </label>
                  <SearchableAccountSelect
                    accounts={cashBankAccounts}
                    value={fromAccountId}
                    onChange={setFromAccountId}
                    placeholder="-- Pilih / Cari Rekening Asal --"
                    required
                    size="md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Ke Rekening Kas/Bank Tujuan (Debit) <span className="text-rose-400">*</span>
                  </label>
                  <SearchableAccountSelect
                    accounts={cashBankAccounts}
                    value={toAccountId}
                    onChange={setToAccountId}
                    placeholder="-- Pilih / Cari Rekening Tujuan --"
                    required
                    size="md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nominal Transfer (Rp) <span className="text-rose-400">*</span>
                  </label>
                  <IndonesianNumericInput
                    prefix="Rp"
                    placeholder="0"
                    value={transferAmount}
                    onChange={(val) => setTransferAmount(val)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 bg-slate-900/60 border border-slate-700 rounded-lg">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Biaya Admin (Rp)
                    </label>
                    <IndonesianNumericInput
                      prefix="Rp"
                      placeholder="0"
                      value={adminFeeAmount}
                      onChange={(val) => setAdminFeeAmount(val)}
                      className="w-full bg-slate-800 border border-slate-700 rounded pr-2.5 py-1 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Akun Beban Admin
                    </label>
                    <SearchableAccountSelect
                      accounts={accounts.filter((a) => a.category === 'BEBAN')}
                      value={adminFeeAccountId}
                      onChange={setAdminFeeAccountId}
                      placeholder="-- Cari Beban --"
                      size="xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Baris 3: Keterangan Transaksi */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Keterangan Transaksi <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              placeholder="Contoh: Penerimaan Pembayaran Jasa / Pembayaran Sewa Kantor"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          {/* KAS MASUK & KAS KELUAR: Rincian Akun Alokasi */}
          {(type === 'KAS_MASUK' || type === 'KAS_KELUAR') && (
            <div className="space-y-4 pt-2 border-t border-slate-700">
              {/* Allocations Breakdown */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    {type === 'KAS_MASUK'
                      ? 'Rincian Akun Sumber / Pendapatan (Kredit)'
                      : 'Rincian Akun Beban / Pengeluaran (Debit)'}
                  </label>
                  <button
                    type="button"
                    onClick={addAllocationLine}
                    className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Baris Baru
                  </button>
                </div>

                <div className="space-y-2.5">
                  {allocations.map((alloc) => (
                    <div
                      key={alloc.id}
                      className="p-3 bg-slate-900/90 border border-slate-700/80 rounded-xl space-y-2 shadow-xs"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div className="sm:col-span-6">
                          <SearchableAccountSelect
                            accounts={allAccountsSorted}
                            value={alloc.accountId}
                            onChange={(val) =>
                              updateAllocationField(alloc.id, 'accountId', val)
                            }
                            placeholder="-- Pilih / Cari Akun Alokasi --"
                            required
                            size="sm"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <IndonesianNumericInput
                            prefix="Rp"
                            placeholder="Nominal Rp"
                            value={alloc.amount}
                            onChange={(val) =>
                              updateAllocationField(alloc.id, 'amount', val)
                            }
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg pr-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                            required
                          />
                        </div>

                        <div className="sm:col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() => removeAllocationLine(alloc.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="Hapus baris"
                            disabled={allocations.length <= 1}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Catatan / Link Nominal per baris (Maks. 140 karakter) */}
                      <div className="flex items-center gap-2 pt-1.5 border-t border-slate-800">
                        <div className="relative flex-1">
                          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500">
                            <Link2 className="w-3.5 h-3.5" />
                          </div>
                          <input
                            type="text"
                            maxLength={140}
                            value={alloc.description || ''}
                            onChange={(e) =>
                              updateAllocationField(alloc.id, 'description', e.target.value)
                            }
                            placeholder="Catatan / Link bukti nominal baris ini (maks. 140 karakter)..."
                            className="w-full bg-slate-950/70 border border-slate-800 focus:border-emerald-500/80 rounded-lg pl-8 pr-14 py-1 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
                          />
                          <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-[10px] font-mono text-slate-400">
                            {(alloc.description || '').length}/140
                          </div>
                        </div>
                        {alloc.description && (alloc.description.startsWith('http://') || alloc.description.startsWith('https://')) && (
                          <a
                            href={alloc.description}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-blue-300 border border-slate-700 rounded-lg flex items-center gap-1 text-[10px] shrink-0 font-medium transition-colors"
                            title="Buka tautan di tab baru"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Buka</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 p-2.5 bg-slate-900 border border-slate-700 rounded-lg flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-400">Total Nominal Transaksi:</span>
                  <span className="text-emerald-400 text-sm font-mono">
                    {formatRupiah(totalAllocations)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* JURNAL UMUM SPECIFIC FORM */}
          {type === 'JURNAL_UMUM' && (
            <div className="space-y-4 pt-2 border-t border-slate-700">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Detail Baris Jurnal Double-Entry
                </label>
                <button
                  type="button"
                  onClick={addJournalLine}
                  className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Baris Jurnal
                </button>
              </div>

              <div className="space-y-2.5">
                {journalLines.map((line) => (
                  <div
                    key={line.id}
                    className="p-3 bg-slate-900/90 border border-slate-700/80 rounded-xl space-y-2 shadow-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-5">
                        <SearchableAccountSelect
                          accounts={allAccountsSorted}
                          value={line.accountId}
                          onChange={(val) =>
                            updateJournalLineField(line.id, 'accountId', val)
                          }
                          placeholder="-- Pilih / Cari Akun --"
                          required
                          size="sm"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <IndonesianNumericInput
                          prefix="D: Rp"
                          placeholder="0"
                          value={line.debit}
                          onChange={(val) =>
                            updateJournalLineField(line.id, 'debit', val)
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg pr-2.5 py-1.5 text-xs font-mono text-indigo-300 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <IndonesianNumericInput
                          prefix="K: Rp"
                          placeholder="0"
                          value={line.credit}
                          onChange={(val) =>
                            updateJournalLineField(line.id, 'credit', val)
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg pr-2.5 py-1.5 text-xs font-mono text-amber-300 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div className="sm:col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => removeJournalLine(line.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Catatan / Memo / Link Nominal Baris Jurnal (Maks. 140 karakter) */}
                    <div className="flex items-center gap-2 pt-1.5 border-t border-slate-800">
                      <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500">
                          <Link2 className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type="text"
                          maxLength={140}
                          value={line.memo || ''}
                          onChange={(e) =>
                            updateJournalLineField(line.id, 'memo', e.target.value)
                          }
                          placeholder="Catatan / Memo / Link nominal baris jurnal ini (maks. 140 karakter)..."
                          className="w-full bg-slate-950/70 border border-slate-800 focus:border-emerald-500/80 rounded-lg pl-8 pr-14 py-1 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
                        />
                        <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-[10px] font-mono text-slate-400">
                          {(line.memo || '').length}/140
                        </div>
                      </div>
                      {line.memo && (line.memo.startsWith('http://') || line.memo.startsWith('https://')) && (
                        <a
                          href={line.memo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-blue-300 border border-slate-700 rounded-lg flex items-center gap-1 text-[10px] shrink-0 font-medium transition-colors"
                          title="Buka tautan di tab baru"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Buka</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Journal Balance Summary */}
              <div
                className={`p-3.5 border rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-bold ${
                  isJournalBalanced
                    ? 'bg-emerald-950/50 border-emerald-800 text-emerald-300'
                    : 'bg-rose-950/60 border-rose-700 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {isJournalBalanced ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <span className="block font-bold">
                      Status Jurnal:{' '}
                      {isJournalBalanced
                        ? 'SEIMBANG (Debit = Kredit)'
                        : 'BELUM SEIMBANG (Selisih ' +
                          formatRupiah(Math.abs(totalJournalDebit - totalJournalCredit)) +
                          ')'}
                    </span>
                    {!isJournalBalanced && (
                      <span className="text-[11px] font-normal text-rose-300/90 block mt-0.5">
                        Tombol simpan dinonaktifkan sampai Total Debit dan Kredit seimbang.
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                  {!isJournalBalanced && Math.abs(totalJournalDebit - totalJournalCredit) > 0 && (
                    <button
                      type="button"
                      onClick={handleAutoBalance}
                      className="px-2.5 py-1 bg-rose-800 hover:bg-rose-700 text-white rounded text-[11px] font-semibold transition-colors shrink-0 shadow"
                      title="Otomatis sesuaikan nominal baris terakhir agar seimbang"
                    >
                      Seimbangkan Otomatis
                    </button>
                  )}
                  <div className="font-mono text-right space-x-2 text-xs">
                    <span>D: {formatRupiah(totalJournalDebit)}</span>
                    <span className="text-slate-400">|</span>
                    <span>K: {formatRupiah(totalJournalCredit)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={(type === 'JURNAL_UMUM' && !isJournalBalanced) || isFormLocked}
              className={`px-5 py-2 text-xs font-bold rounded-lg transition-all shadow-md ${
                (type === 'JURNAL_UMUM' && !isJournalBalanced) || isFormLocked
                  ? 'bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed opacity-60'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
              }`}
              title={
                isFormLocked
                  ? 'Tidak dapat menyimpan: Periode transaksi terkunci oleh Tanggal Cut-Off Data.'
                  : type === 'JURNAL_UMUM' && !isJournalBalanced
                  ? 'Tidak dapat menyimpan: Total Debit dan Total Kredit harus seimbang.'
                  : ''
              }
            >
              {editingTransaction ? 'Simpan Perubahan' : 'Posting Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
