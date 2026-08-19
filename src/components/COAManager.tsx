import React, { useState } from 'react';
import {
  FolderTree,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  X,
  Wallet,
  Power,
  Ban,
  CheckCircle2,
  FileText,
  Upload,
  Download,
  BookOpen,
  FileSpreadsheet,
  HelpCircle,
} from 'lucide-react';
import { Account, AccountCategory, AccountSubcategory, NormalBalance, Transaction, DatabaseMeta } from '../types';
import {
  formatRupiah,
  calculateAccountBalances,
  getAccountOpeningBalance,
  getAccountSubcategory,
  PSAK_SUBCATEGORIES,
} from '../utils/accounting';
import { sanitizeAccountCode, canUserEditDatabaseContent } from '../utils/storage';
import { IndonesianNumericInput } from './common/IndonesianNumericInput';
import { ImportCOAModal } from './ImportCOAModal';
import { COAGuideModal } from './COAGuideModal';
import { downloadCOAExcelFile, downloadBlankCOATemplate } from '../utils/coaExcelHelper';
import { INITIAL_ACCOUNTS } from '../data/initialData';

interface COAManagerProps {
  accounts: Account[];
  transactions: Transaction[];
  onAddAccount: (newAccount: Omit<Account, 'id'>) => void;
  onUpdateAccount: (account: Account) => void;
  onDeleteAccount: (accountId: string) => void;
  onImportAccounts?: (importedAccounts: Account[], mode: 'MERGE_UPDATE' | 'MERGE_SKIP' | 'REPLACE_ALL') => void;
  onNavigateTab?: (tab: string, subTab?: string) => void;
  currentUserEmail?: string | null;
  databaseMeta?: DatabaseMeta | null;
}

export const COAManager: React.FC<COAManagerProps> = ({
  accounts,
  transactions,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onImportAccounts,
  onNavigateTab,
  currentUserEmail,
  databaseMeta,
}) => {
  const canEdit = canUserEditDatabaseContent(databaseMeta, currentUserEmail);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AccountCategory | 'ALL'>('ALL');
  const [selectedSubcategoryFilter, setSelectedSubcategoryFilter] = useState<AccountSubcategory | 'ALL'>('ALL');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  // Form Field States
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [parentCode, setParentCode] = useState('');
  const [category, setCategory] = useState<AccountCategory>('ASET');
  const [subcategory, setSubcategory] = useState<AccountSubcategory>('ASET_LANCAR');
  const [normalBalance, setNormalBalance] = useState<NormalBalance>('DEBIT');
  const [isHeader, setIsHeader] = useState(false);
  const [isCashBank, setIsCashBank] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [initialBalance, setInitialBalance] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Delete Warning Modal
  const [deleteCandidate, setDeleteCandidate] = useState<Account | null>(null);
  const [deleteTrxCount, setDeleteTrxCount] = useState<number>(0);

  const balanceMap = calculateAccountBalances(accounts, transactions);

  const categoriesList: { id: AccountCategory | 'ALL'; label: string }[] = [
    { id: 'ALL', label: 'Semua Kategori' },
    { id: 'ASET', label: '1 - Aset / Harta' },
    { id: 'KEWAJIBAN', label: '2 - Kewajiban / Utang' },
    { id: 'EKUITAS', label: '3 - Ekuitas / Modal' },
    { id: 'PENDAPATAN', label: '4 - Pendapatan' },
    { id: 'BEBAN', label: '5 - Beban / Biaya' },
  ];

  // Helper to count referenced transactions for an account
  const getTransactionCount = (accId: string) => {
    let count = 0;
    (transactions || []).forEach((trx) => {
      if (
        trx.mainAccountId === accId ||
        trx.fromAccountId === accId ||
        trx.toAccountId === accId ||
        trx.adminFeeAccountId === accId ||
        trx.allocations?.some((alloc) => alloc.accountId === accId) ||
        trx.journalLines?.some((line) => line.accountId === accId)
      ) {
        count++;
      }
    });
    return count;
  };

  // Auto set normal balance and default subcategory when category changes
  const handleCategoryChange = (cat: AccountCategory) => {
    setCategory(cat);
    if (cat === 'ASET' || cat === 'BEBAN') {
      setNormalBalance('DEBIT');
    } else {
      setNormalBalance('KREDIT');
    }

    // Assign default sensible subcategory
    if (cat === 'ASET') setSubcategory('ASET_LANCAR');
    else if (cat === 'KEWAJIBAN') setSubcategory('UTANG_LANCAR');
    else if (cat === 'EKUITAS') setSubcategory('MODAL');
    else if (cat === 'PENDAPATAN') setSubcategory('PENDAPATAN');
    else if (cat === 'BEBAN') setSubcategory('BEBAN');
  };

  const handleOpenAddModal = () => {
    setEditingAccount(null);
    setCode('');
    setName('');
    setParentCode('');
    setCategory('ASET');
    setSubcategory('ASET_LANCAR');
    setNormalBalance('DEBIT');
    setIsHeader(false);
    setIsCashBank(false);
    setIsActive(true);
    setInitialBalance(0);
    setDescription('');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (acc: Account) => {
    setEditingAccount(acc);
    setCode(acc.code);
    setName(acc.name);
    setParentCode(acc.parentCode || '');
    setCategory(acc.category);
    setSubcategory(getAccountSubcategory(acc));
    setNormalBalance(acc.normalBalance);
    setIsHeader(acc.isHeader === true);
    setIsCashBank(acc.isCashBank);
    setIsActive(acc.isActive !== false);
    setInitialBalance(getAccountOpeningBalance(acc, transactions));
    setDescription(acc.description || '');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleToggleActive = (acc: Account) => {
    const newStatus = acc.isActive === false ? true : false;
    onUpdateAccount({
      ...acc,
      isActive: newStatus,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanCode = sanitizeAccountCode(code.trim());
    const cleanParent = sanitizeAccountCode(parentCode.trim());

    if (!cleanCode || !name.trim()) {
      setErrorMsg('Kode Akun dan Nama Akun wajib diisi!');
      return;
    }

    // Unique Code Validation
    const codeExists = accounts.some(
      (a) => sanitizeAccountCode(a.code).toLowerCase() === cleanCode.toLowerCase() && a.id !== editingAccount?.id
    );

    if (codeExists) {
      setErrorMsg(`Kode Akun '${cleanCode}' sudah digunakan oleh akun lain!`);
      return;
    }

    if (editingAccount) {
      onUpdateAccount({
        ...editingAccount,
        code: cleanCode,
        name: name.trim(),
        parentCode: cleanParent || undefined,
        category,
        subcategory,
        normalBalance,
        isHeader,
        isCashBank: isHeader ? false : isCashBank,
        isActive,
        initialBalance: isHeader ? 0 : Number(initialBalance) || 0,
        description: description.trim(),
      });
    } else {
      onAddAccount({
        code: cleanCode,
        name: name.trim(),
        parentCode: cleanParent || undefined,
        category,
        subcategory,
        normalBalance,
        isHeader,
        isCashBank: isHeader ? false : isCashBank,
        isActive,
        initialBalance: isHeader ? 0 : Number(initialBalance) || 0,
        description: description.trim(),
      });
    }

    setIsModalOpen(false);
  };

  const handleDeleteClick = (acc: Account) => {
    const count = getTransactionCount(acc.id);
    setDeleteCandidate(acc);
    setDeleteTrxCount(count);
  };

  const confirmDelete = () => {
    if (deleteCandidate && deleteTrxCount === 0) {
      onDeleteAccount(deleteCandidate.id);
      setDeleteCandidate(null);
    }
  };

  // Filter accounts
  const filteredAccounts = accounts
    .filter((acc) => {
      if (selectedCategory !== 'ALL' && acc.category !== selectedCategory) return false;
      const sub = getAccountSubcategory(acc);
      if (selectedSubcategoryFilter !== 'ALL' && sub !== selectedSubcategoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const subLabel = PSAK_SUBCATEGORIES.find((s) => s.id === sub)?.label.toLowerCase() || '';
        return (
          acc.code.toLowerCase().includes(q) ||
          acc.name.toLowerCase().includes(q) ||
          acc.category.toLowerCase().includes(q) ||
          subLabel.includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => a.code.localeCompare(b.code));

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FolderTree className="w-6 h-6 text-emerald-400" />
            Chart of Accounts (Daftar Akun / COA)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Kelola bagan akun standar untuk pengelompokan transaksi dan pembuatan laporan keuangan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-coa-guide"
            onClick={() => setIsGuideModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-700/90 hover:bg-slate-600 text-teal-300 text-xs font-semibold rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer border border-teal-500/30"
          >
            <BookOpen className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline">Panduan Format</span>
            <span className="sm:hidden">Panduan</span>
          </button>

          <button
            id="btn-coa-download-template"
            onClick={() => downloadCOAExcelFile(accounts.length > 0 ? accounts : INITIAL_ACCOUNTS, 'Template_Akun_COA_Nirlaba.xlsx')}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-700/90 hover:bg-slate-600 text-slate-200 text-xs font-semibold rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer border border-slate-600"
            title="Download Template Excel Resmi (.xlsx)"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Template Excel</span>
            <span className="md:hidden">Template</span>
          </button>

          {canEdit && (
            <button
              id="btn-coa-import-excel"
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700/90 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer border border-emerald-500/40"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Excel/CSV</span>
            </button>
          )}

          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('laporan', 'daftar-coa')}
              className="flex items-center gap-2 px-3 py-2 bg-slate-700/90 hover:bg-slate-600 text-white text-xs font-semibold rounded-lg transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Laporan COA</span>
            </button>
          )}

          {canEdit ? (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-all shadow-md active:scale-95 cursor-pointer"
              id="btn-add-account"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Akun</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/60 border border-slate-700/60 rounded-lg text-slate-300 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Mode Penglihat (Read-Only)</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 text-white flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Category Pills & Subcategory Dropdown */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex overflow-x-auto gap-1.5 pb-1 md:pb-0 scrollbar-none">
            {categoriesList.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSelectedSubcategoryFilter('ALL');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <select
            value={selectedSubcategoryFilter}
            onChange={(e) => setSelectedSubcategoryFilter(e.target.value as any)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Semua Struktur PSAK</option>
            {PSAK_SUBCATEGORIES.filter(
              (s) => selectedCategory === 'ALL' || s.category === selectedCategory
            ).map((s) => (
              <option key={s.id} value={s.id}>
                {s.order}. {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari kode, nama, atau struktur PSAK..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Account Table */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/80 border-b border-slate-700 text-slate-400 uppercase text-[10px] font-semibold">
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Nama Akun</th>
                <th className="py-3 px-4">Kategori & Pos Norma PSAK</th>
                <th className="py-3 px-4 text-center">Saldo Normal</th>
                <th className="py-3 px-4 text-center">Kas / Bank</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Saldo Awal</th>
                <th className="py-3 px-4 text-right">Saldo Terkini</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-200">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    Tidak ada akun yang sesuai dengan pencarian atau filter.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const bal = balanceMap.get(acc.id);
                  const endingBalance = bal ? bal.endingBalance : acc.initialBalance;
                  const trxCount = getTransactionCount(acc.id);
                  const subcat = getAccountSubcategory(acc);
                  const subcatMeta = PSAK_SUBCATEGORIES.find((s) => s.id === subcat);

                  return (
                    <tr
                      key={acc.id}
                      className={`hover:bg-slate-700/30 transition-colors ${
                        acc.isActive === false ? 'opacity-60 bg-slate-900/30' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        <div className="flex items-center gap-1.5">
                          {acc.parentCode && (
                            <span className="text-slate-500 font-normal select-none">↳</span>
                          )}
                          <span>{acc.code}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-white">
                        <div className="flex items-center gap-2">
                          <span className={acc.isHeader ? 'font-bold text-emerald-300' : ''}>{acc.name}</span>
                          {acc.isHeader && (
                            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-semibold uppercase">
                              Header (Induk)
                            </span>
                          )}
                          {acc.isActive === false && (
                            <span className="text-[9px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded uppercase font-semibold">
                              Nonaktif
                            </span>
                          )}
                        </div>
                        {acc.parentCode && (
                          <div className="text-[10px] text-slate-400 font-mono">
                            Sub dari: {acc.parentCode}
                          </div>
                        )}
                        {acc.description && (
                          <div className="text-[10px] text-slate-400">{acc.description}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                              acc.category === 'ASET'
                                ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                : acc.category === 'KEWAJIBAN'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : acc.category === 'EKUITAS'
                                ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                : acc.category === 'PENDAPATAN'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}
                          >
                            {acc.category}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400 bg-slate-900/80 px-1.5 py-0.5 rounded border border-slate-700/60">
                            {subcatMeta?.label || subcat}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                            acc.normalBalance === 'DEBIT'
                              ? 'text-indigo-300 bg-indigo-950/60'
                              : 'text-amber-300 bg-amber-950/60'
                          }`}
                        >
                          {acc.normalBalance}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {acc.isCashBank ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                            <Wallet className="w-3 h-3" />
                            Kas/Bank
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[10px]">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {acc.isActive !== false ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                            <Ban className="w-3 h-3 text-slate-500" />
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-300">
                        {formatRupiah(getAccountOpeningBalance(acc, transactions))}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                        {formatRupiah(endingBalance)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {canEdit ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenEditModal(acc)}
                              className="p-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded transition-colors"
                              title="Edit Akun"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleToggleActive(acc)}
                              className={`p-1.5 rounded transition-colors border ${
                                acc.isActive !== false
                                  ? 'bg-amber-950/50 hover:bg-amber-900/80 text-amber-300 border-amber-800/40'
                                  : 'bg-emerald-950/50 hover:bg-emerald-900/80 text-emerald-300 border-emerald-800/40'
                              }`}
                              title={acc.isActive !== false ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(acc)}
                              className={`p-1.5 rounded transition-colors border ${
                                trxCount > 0
                                  ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-pointer'
                                  : 'bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 hover:text-white border-rose-800/40'
                              }`}
                              title={
                                trxCount > 0
                                  ? `Sudah Ada ${trxCount} Transaksi - Tidak dapat dihapus`
                                  : 'Hapus Akun'
                              }
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">Hanya Lihat</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-lg w-full text-white shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-900/80">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FolderTree className="w-5 h-5 text-emerald-400" />
                {editingAccount ? 'Edit Akun COA' : 'Tambah Akun COA Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-lg text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Kode Akun <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    name="coa_account_code_no_autofill"
                    id="coa_account_code_no_autofill"
                    autoComplete="off"
                    data-1p-ignore="true"
                    data-lpignore="true"
                    placeholder="Contoh: 1-1004"
                    value={code}
                    onChange={(e) => setCode(sanitizeAccountCode(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Kategori Akun
                  </label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value as AccountCategory)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ASET">1 - ASET (Harta)</option>
                    <option value="KEWAJIBAN">2 - KEWAJIBAN (Utang)</option>
                    <option value="EKUITAS">3 - EKUITAS (Modal)</option>
                    <option value="PENDAPATAN">4 - PENDAPATAN</option>
                    <option value="BEBAN">5 - BEBAN (Biaya)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Pos / Subkategori Laporan (Norma PSAK) <span className="text-rose-400">*</span>
                </label>
                <select
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value as AccountSubcategory)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                >
                  <optgroup label={`Pos Sesuai Kategori (${category})`}>
                    {PSAK_SUBCATEGORIES.filter((s) => s.category === category).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.order}. {s.label} ({s.group === 'NERACA' ? 'Neraca' : 'Laba Rugi'})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Semua Pos Standar PSAK Lainnya">
                    {PSAK_SUBCATEGORIES.filter((s) => s.category !== category).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.order}. {s.label} ({s.group === 'NERACA' ? 'Neraca' : 'Laba Rugi'})
                      </option>
                    ))}
                  </optgroup>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  Menentukan penempatan dinamis akun ini pada laporan keuangan Neraca atau Laba Rugi sesuai standar PSAK.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nama Akun <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Kas Operasional Cabang"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Saldo Normal
                  </label>
                  <select
                    value={normalBalance}
                    onChange={(e) => setNormalBalance(e.target.value as NormalBalance)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="DEBIT">DEBIT</option>
                    <option value="KREDIT">KREDIT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Saldo Awal (Rp)
                  </label>
                  <IndonesianNumericInput
                    prefix="Rp"
                    placeholder="0"
                    value={initialBalance}
                    onChange={(val) => setInitialBalance(val)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <p className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3 shrink-0" />
                    Otomatis dijurnal umum dilawankan ke Modal Pemilik agar Neraca seimbang.
                  </p>
                </div>
              </div>

              {/* Is Header / Akun Induk Checkbox */}
              <div className="p-3 bg-slate-900/60 border border-slate-700/80 rounded-lg flex items-center justify-between">
                <div>
                  <label className="text-xs font-semibold text-white flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isHeader}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIsHeader(checked);
                        if (checked) {
                          setIsCashBank(false);
                          setInitialBalance(0);
                        }
                      }}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-slate-800 border-slate-700"
                    />
                    Jadikan Akun Induk (Header / Summary)
                  </label>
                  <p className="text-[10px] text-slate-400 mt-0.5 pl-6">
                    Akun header tidak dapat dipakai untuk transaksi. Nominalnya otomatis merupakan penjumlahan (sum) dari akun anak di bawahnya.
                  </p>
                </div>
              </div>

              {/* Akun Induk (Parent Account) Selector for child accounts */}
              {!isHeader && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Akun Induk / Header (Opsional)
                  </label>
                  <select
                    value={parentCode}
                    onChange={(e) => setParentCode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="">-- Bukan Sub Akun (Tidak Memiliki Induk Langsung) --</option>
                    {accounts
                      .filter((a) => a.isHeader || a.code.endsWith('000') || a.code.endsWith('00'))
                      .filter((a) => a.id !== editingAccount?.id)
                      .map((p) => (
                        <option key={p.id} value={p.code}>
                          {p.code} - {p.name} ({p.category})
                        </option>
                      ))}
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Pilih akun header/induk agar saldo akun ini terakumulasi otomatis ke total header tersebut.
                  </p>
                </div>
              )}

              {/* Is Active Status Option */}
              <div className="p-3 bg-slate-900/60 border border-slate-700/80 rounded-lg flex items-center justify-between">
                <div>
                  <label className="block text-xs font-semibold text-white mb-0.5">
                    Status Akun
                  </label>
                  <p className="text-[10px] text-slate-400">
                    Akun nonaktif disembunyikan dari pilihan transaksi baru.
                  </p>
                </div>
                <select
                  value={isActive ? 'ACTIVE' : 'INACTIVE'}
                  onChange={(e) => setIsActive(e.target.value === 'ACTIVE')}
                  className="bg-slate-800 text-white border border-slate-700 rounded px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="ACTIVE">Aktif</option>
                  <option value="INACTIVE">Nonaktif</option>
                </select>
              </div>

              {/* Is Cash / Bank Checkbox (Only if not header) */}
              {!isHeader && (
                <div className="p-3 bg-slate-900/60 border border-slate-700/80 rounded-lg flex items-center justify-between">
                  <div>
                    <label className="text-xs font-semibold text-white flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isCashBank}
                        onChange={(e) => setIsCashBank(e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-slate-800 border-slate-700"
                      />
                      Merupakan Akun Kas / Bank
                    </label>
                    <p className="text-[10px] text-slate-400 mt-0.5 pl-6">
                      Akun ini akan dapat dipilih pada opsi rekening Kas/Bank di form Kas Masuk, Kas Keluar, & Transfer.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Keterangan / Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Catatan detail mengenai akun ini..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
                >
                  {editingAccount ? 'Simpan Perubahan' : 'Tambah Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation / Restriction Modal */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-md w-full text-white shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2 bg-rose-500/10 rounded-lg">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">
                {deleteTrxCount > 0 ? 'Akun Tidak Dapat Dihapus' : 'Konfirmasi Hapus Akun'}
              </h3>
            </div>

            <p className="text-xs text-slate-300">
              Akun: <span className="font-bold text-white font-mono">{deleteCandidate.code} - {deleteCandidate.name}</span>
            </p>

            {deleteTrxCount > 0 ? (
              <div className="p-3.5 bg-amber-950/80 border border-amber-800/80 rounded-lg text-amber-200 text-xs space-y-2">
                <p className="font-bold flex items-center gap-1.5 text-amber-300">
                  <Ban className="w-4 h-4 shrink-0" />
                  Terhubung dengan {deleteTrxCount} Transaksi
                </p>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Akun ini <strong>tidak dapat dihapus</strong> karena sudah memiliki riwayat transaksi terkait. Menghapus akun yang berpengaruh pada transaksi akan merusak integritas pembukuan dan laporan keuangan.
                </p>
                <p className="text-emerald-400 text-[11px] font-medium pt-1">
                  Solusi: Anda dapat menonaktifkan akun ini agar tidak dapat dipilih lagi pada transaksi baru, atau mengubah data akun ini jika diperlukan.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Apakah Anda yakin ingin menghapus akun ini secara permanen? Tindakan ini tidak dapat dibatalkan.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-700/80">
              <button
                onClick={() => {
                  setDeleteCandidate(null);
                }}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors"
              >
                Tutup
              </button>

              {deleteTrxCount > 0 ? (
                <>
                  <button
                    onClick={() => {
                      handleOpenEditModal(deleteCandidate);
                      setDeleteCandidate(null);
                    }}
                    className="px-3.5 py-2 bg-slate-600 hover:bg-slate-500 text-white text-xs font-medium rounded-lg transition-colors"
                  >
                    Ubah Akun
                  </button>
                  <button
                    onClick={() => {
                      handleToggleActive(deleteCandidate);
                      setDeleteCandidate(null);
                    }}
                    className={`px-4 py-2 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm flex items-center gap-1.5 ${
                      deleteCandidate.isActive !== false
                        ? 'bg-amber-600 hover:bg-amber-500'
                        : 'bg-emerald-600 hover:bg-emerald-500'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{deleteCandidate.isActive !== false ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
                >
                  Ya, Hapus Akun
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Import COA Excel Modal */}
      <ImportCOAModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        existingAccounts={accounts}
        onImportSuccess={(importedAccs, mode) => {
          if (onImportAccounts) {
            onImportAccounts(importedAccs, mode);
          }
        }}
        onOpenGuide={() => {
          setIsImportModalOpen(false);
          setIsGuideModalOpen(true);
        }}
      />

      {/* COA Format & Guide Tutorial Modal */}
      <COAGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
        onOpenImport={() => setIsImportModalOpen(true)}
      />
    </div>
  );
};
