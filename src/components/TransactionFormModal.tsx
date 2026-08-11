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
} from 'lucide-react';
import {
  Account,
  AllocationLine,
  JournalLine,
  Transaction,
  TransactionType,
} from '../types';
import { formatRupiah } from '../utils/accounting';

interface TransactionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>, editId?: string) => void;
  accounts: Account[];
  initialType: TransactionType;
  editingTransaction?: Transaction | null;
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  accounts,
  initialType,
  editingTransaction,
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

  // Filter active accounts or accounts currently selected in this form
  const isAccountSelectable = (acc: Account) => {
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

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-2xl w-full text-white shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-900/90">
          <div className="flex items-center gap-2">
            {type === 'KAS_MASUK' && <PlusCircle className="w-5 h-5 text-emerald-400" />}
            {type === 'KAS_KELUAR' && <MinusCircle className="w-5 h-5 text-rose-400" />}
            {type === 'TRANSFER' && <ArrowLeftRight className="w-5 h-5 text-indigo-400" />}
            {type === 'JURNAL_UMUM' && <BookOpen className="w-5 h-5 text-amber-400" />}
            <h3 className="text-base font-bold text-white">
              {editingTransaction ? 'Edit Transaksi' : 'Input Transaksi Baru'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Type Selector Tabs */}
        {!editingTransaction && (
          <div className="grid grid-cols-4 bg-slate-900/50 p-2 border-b border-slate-700 text-xs font-semibold gap-1">
            <button
              type="button"
              onClick={() => handleTypeChange('KAS_MASUK')}
              className={`py-2 rounded-lg text-center transition-all ${
                type === 'KAS_MASUK'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Kas Masuk
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('KAS_KELUAR')}
              className={`py-2 rounded-lg text-center transition-all ${
                type === 'KAS_KELUAR'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Kas Keluar
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('TRANSFER')}
              className={`py-2 rounded-lg text-center transition-all ${
                type === 'TRANSFER'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Transfer
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('JURNAL_UMUM')}
              className={`py-2 rounded-lg text-center transition-all ${
                type === 'JURNAL_UMUM'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Jurnal Umum
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-lg text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Common Fields */}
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

          {(type === 'KAS_MASUK' || type === 'KAS_KELUAR') && (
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
          )}

          {/* KAS MASUK & KAS KELUAR SPECIFIC FORM */}
          {(type === 'KAS_MASUK' || type === 'KAS_KELUAR') && (
            <div className="space-y-4 pt-2 border-t border-slate-700">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {type === 'KAS_MASUK'
                    ? 'Rekening Kas/Bank Penerima (Debit)'
                    : 'Rekening Kas/Bank Sumber (Kredit)'}
                  <span className="text-rose-400">*</span>
                </label>
                <select
                  value={mainAccountId}
                  onChange={(e) => setMainAccountId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-emerald-500"
                  required
                >
                  <option value="">-- Pilih Rekening Kas / Bank --</option>
                  {cashBankAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} - {acc.name}
                    </option>
                  ))}
                </select>
              </div>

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

                <div className="space-y-2">
                  {allocations.map((alloc, idx) => (
                    <div
                      key={alloc.id}
                      className="p-3 bg-slate-900/80 border border-slate-700/80 rounded-lg grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    >
                      <div className="sm:col-span-6">
                        <select
                          value={alloc.accountId}
                          onChange={(e) =>
                            updateAllocationField(alloc.id, 'accountId', e.target.value)
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                          required
                        >
                          <option value="">-- Pilih Akun Alokasi --</option>
                          {allAccountsSorted.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.code} - {acc.name} ({acc.category})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-5">
                        <input
                          type="number"
                          placeholder="Nominal Rp"
                          value={alloc.amount || ''}
                          onChange={(e) =>
                            updateAllocationField(
                              alloc.id,
                              'amount',
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                          required
                        />
                      </div>

                      <div className="sm:col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => removeAllocationLine(alloc.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded transition-colors"
                          title="Hapus baris"
                          disabled={allocations.length <= 1}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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

          {/* TRANSFER SPECIFIC FORM */}
          {type === 'TRANSFER' && (
            <div className="space-y-4 pt-2 border-t border-slate-700">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Dari Rekening Kas/Bank Asal (Kredit) <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={fromAccountId}
                    onChange={(e) => setFromAccountId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  >
                    <option value="">-- Pilih Rekening Asal --</option>
                    {cashBankAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Ke Rekening Kas/Bank Tujuan (Debit) <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  >
                    <option value="">-- Pilih Rekening Tujuan --</option>
                    {cashBankAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nominal Transfer (Rp) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={transferAmount || ''}
                  onChange={(e) => setTransferAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-900/60 border border-slate-700 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Biaya Admin Bank (Opsional Rp)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={adminFeeAmount || ''}
                    onChange={(e) => setAdminFeeAmount(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Akun Beban Admin Bank
                  </label>
                  <select
                    value={adminFeeAccountId}
                    onChange={(e) => setAdminFeeAccountId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">-- Pilih Akun Beban --</option>
                    {accounts
                      .filter((a) => a.category === 'BEBAN')
                      .map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.code} - {acc.name}
                        </option>
                      ))}
                  </select>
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

              <div className="space-y-2">
                {journalLines.map((line) => (
                  <div
                    key={line.id}
                    className="p-3 bg-slate-900/80 border border-slate-700/80 rounded-lg grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <div className="sm:col-span-5">
                      <select
                        value={line.accountId}
                        onChange={(e) =>
                          updateJournalLineField(line.id, 'accountId', e.target.value)
                        }
                        className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        required
                      >
                        <option value="">-- Pilih Akun --</option>
                        {allAccountsSorted.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.code} - {acc.name} ({acc.category})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        placeholder="Debit Rp"
                        value={line.debit || ''}
                        onChange={(e) =>
                          updateJournalLineField(
                            line.id,
                            'debit',
                            parseFloat(e.target.value) || 0
                          )
                        }
                        className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-indigo-300 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        placeholder="Kredit Rp"
                        value={line.credit || ''}
                        onChange={(e) =>
                          updateJournalLineField(
                            line.id,
                            'credit',
                            parseFloat(e.target.value) || 0
                          )
                        }
                        className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-amber-300 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeJournalLine(line.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 rounded transition-colors"
                        title="Hapus baris"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
              disabled={type === 'JURNAL_UMUM' && !isJournalBalanced}
              className={`px-5 py-2 text-xs font-bold rounded-lg transition-all shadow-md ${
                type === 'JURNAL_UMUM' && !isJournalBalanced
                  ? 'bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed opacity-60'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
              }`}
              title={
                type === 'JURNAL_UMUM' && !isJournalBalanced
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
