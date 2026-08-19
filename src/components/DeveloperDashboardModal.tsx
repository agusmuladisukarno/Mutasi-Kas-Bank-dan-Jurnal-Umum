import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  DatabaseMeta,
  Account,
  Transaction,
  DatabaseBackupPayload,
} from '../types';
import {
  DEVELOPER_EMAIL,
  isDeveloperOrEditor,
} from '../utils/billingStorage';
import {
  deleteDatabaseFromCloud,
  fetchAllCloudDatabasesForDeveloper,
  fetchDatabaseDataFromCloud,
} from '../utils/firestoreSync';
import {
  loadAccounts,
  loadTransactions,
  deleteDatabase,
  exportDatabaseBackup,
} from '../utils/storage';
import {
  ShieldAlert,
  Database,
  Users,
  Layers,
  Receipt,
  Search,
  Filter,
  RefreshCw,
  Eye,
  Download,
  Trash2,
  CheckCircle2,
  X,
  Building2,
  User as UserIcon,
  Crown,
  Calendar,
  BookOpen,
  ArrowUpDown,
  FileSpreadsheet,
} from 'lucide-react';

interface DeveloperDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User | null;
  onSelectDatabase?: (db: DatabaseMeta) => void;
  activeDatabaseId?: string;
}

interface DatabaseDetailItem {
  meta: DatabaseMeta;
  accounts: Account[];
  transactions: Transaction[];
  loading?: boolean;
}

export const DeveloperDashboardModal: React.FC<DeveloperDashboardModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSelectDatabase,
  activeDatabaseId,
}) => {
  const [dbItems, setDbItems] = useState<DatabaseDetailItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedOwnerFilter, setSelectedOwnerFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'NAME' | 'TRANSACTIONS'>('NEWEST');

  // Inspect Sub-Modal State
  const [inspectTarget, setInspectTarget] = useState<DatabaseDetailItem | null>(null);
  const [inspectTab, setInspectTab] = useState<'COA' | 'TRANSACTIONS'>('COA');

  // Delete Target State
  const [deleteTarget, setDeleteTarget] = useState<DatabaseMeta | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const userEmail = currentUser?.email || '';
  const isDev =
    userEmail.toLowerCase() === DEVELOPER_EMAIL.toLowerCase() ||
    isDeveloperOrEditor(userEmail);

  // Load all databases from Cloud Firestore + Local Cache
  const loadAllDatabases = async () => {
    setIsLoading(true);
    try {
      const metas = await fetchAllCloudDatabasesForDeveloper();

      // Fetch accounts and transactions for each DB
      const items: DatabaseDetailItem[] = await Promise.all(
        metas.map(async (meta) => {
          const data = await fetchDatabaseDataFromCloud(meta.id);
          return {
            meta,
            accounts: data.accounts || [],
            transactions: data.transactions || [],
          };
        })
      );

      setDbItems(items);
    } catch (err) {
      console.error('Failed to load all developer databases:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isDev) {
      loadAllDatabases();
    }
  }, [isOpen, isDev]);

  if (!isOpen) return null;

  // Security Gate if not developer
  if (!isDev) {
    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-red-500/50 rounded-2xl max-w-md w-full p-6 text-center shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto border border-red-500/40">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-white">Akses Pengembang Dibatasi</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Halaman ini merupakan Dasbor Khusus Pengembang Utama (<b>{DEVELOPER_EMAIL}</b>).
              Akun Anda (<b>{userEmail || 'Tamu'}</b>) tidak memiliki akses ke dasbor ini.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    );
  }

  // Filter & Search Logic
  const uniqueOwners = Array.from(
    new Set(dbItems.map((item) => item.meta.ownerId || item.meta.ownerName || 'Unknown'))
  ).filter(Boolean);

  const filteredItems = dbItems
    .filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        item.meta.name.toLowerCase().includes(q) ||
        (item.meta.companyName && item.meta.companyName.toLowerCase().includes(q)) ||
        (item.meta.ownerId && item.meta.ownerId.toLowerCase().includes(q)) ||
        (item.meta.ownerName && item.meta.ownerName.toLowerCase().includes(q)) ||
        item.meta.id.toLowerCase().includes(q);

      const matchOwner =
        selectedOwnerFilter === 'ALL' ||
        item.meta.ownerId === selectedOwnerFilter ||
        item.meta.ownerName === selectedOwnerFilter;

      return matchSearch && matchOwner;
    })
    .sort((a, b) => {
      if (sortBy === 'NEWEST') {
        return new Date(b.meta.createdAt || 0).getTime() - new Date(a.meta.createdAt || 0).getTime();
      }
      if (sortBy === 'OLDEST') {
        return new Date(a.meta.createdAt || 0).getTime() - new Date(b.meta.createdAt || 0).getTime();
      }
      if (sortBy === 'NAME') {
        return a.meta.name.localeCompare(b.meta.name);
      }
      if (sortBy === 'TRANSACTIONS') {
        return b.transactions.length - a.transactions.length;
      }
      return 0;
    });

  // Calculate Overall Metrics
  const totalDatabases = dbItems.length;
  const totalOwners = uniqueOwners.length;
  const totalAccountsAcrossAll = dbItems.reduce((acc, item) => acc + item.accounts.length, 0);
  const totalTransactionsAcrossAll = dbItems.reduce((acc, item) => acc + item.transactions.length, 0);

  // Handle Export Single DB
  const handleExportJson = (dbMeta: DatabaseMeta) => {
    const targetItem = dbItems.find((i) => i.meta.id === dbMeta.id);
    const payload = targetItem
      ? {
          meta: targetItem.meta,
          accounts: targetItem.accounts,
          transactions: targetItem.transactions,
          version: '2.0-multidb',
          exportedAt: new Date().toISOString(),
        }
      : exportDatabaseBackup(dbMeta.id);

    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `database-backup-${dbMeta.name.replace(/\s+/g, '_')}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Handle Delete Single DB
  const ConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDatabaseFromCloud(deleteTarget.id);
      deleteDatabase(deleteTarget.id);
      setDbItems((prev) => prev.filter((item) => item.meta.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      console.error('Failed to delete database:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-amber-500/40 text-white rounded-2xl shadow-2xl max-w-6xl w-full flex flex-col max-h-[92vh] overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/40 shadow-inner">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">
                  Dasbor Pengembang - Seluruh Database Pengguna
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full uppercase">
                  Akses Khusus Dev
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Monitoring, verifikasi, inspeksi, dan manajemen multi-tenant database seluruh pengguna aplikasi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadAllDatabases}
              disabled={isLoading}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              title="Segarkan Data dari Cloud Firestore"
            >
              <RefreshCw className={`w-4 h-4 text-emerald-400 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition-colors border border-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Top KPI Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3 shadow-sm">
              <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl border border-blue-500/30">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Total Database
                </span>
                <span className="text-xl font-extrabold font-mono text-white">
                  {totalDatabases} <span className="text-xs font-normal text-slate-400">DB</span>
                </span>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3 shadow-sm">
              <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Pengguna Unik
                </span>
                <span className="text-xl font-extrabold font-mono text-white">
                  {totalOwners} <span className="text-xs font-normal text-slate-400">User</span>
                </span>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3 shadow-sm">
              <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Total Akun COA
                </span>
                <span className="text-xl font-extrabold font-mono text-emerald-400">
                  {totalAccountsAcrossAll} <span className="text-xs font-normal text-slate-400">Akun</span>
                </span>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl flex items-center gap-3 shadow-sm">
              <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Total Transaksi
                </span>
                <span className="text-xl font-extrabold font-mono text-amber-300">
                  {totalTransactionsAcrossAll} <span className="text-xs font-normal text-slate-400">Trx</span>
                </span>
              </div>
            </div>
          </div>

          {/* Search, Owner Filter & Sort Bar */}
          <div className="bg-slate-950/90 border border-slate-800 p-3.5 rounded-xl flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari database, perusahaan, atau email user..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Filter by Owner */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={selectedOwnerFilter}
                onChange={(e) => setSelectedOwnerFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 w-full md:w-auto"
              >
                <option value="ALL">Semua Pemilik / Pengguna</option>
                {uniqueOwners.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>

              {/* Sort By */}
              <div className="flex items-center gap-1.5 ml-auto md:ml-0 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="NEWEST">Terbaru Dibuat</option>
                  <option value="OLDEST">Terlama Dibuat</option>
                  <option value="NAME">Nama Database (A-Z)</option>
                  <option value="TRANSACTIONS">Transaksi Terbanyak</option>
                </select>
              </div>
            </div>
          </div>

          {/* Database List Table / Cards */}
          {isLoading ? (
            <div className="py-12 text-center text-slate-400 space-y-3">
              <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
              <p className="text-xs">Memuat seluruh database pengguna dari Cloud Firestore...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
              <Database className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">Tidak ada database yang ditemukan</p>
              <p className="text-xs text-slate-500">Coba ubah kata kunci pencarian atau filter pengguna Anda</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredItems.map((item) => {
                const isActive = item.meta.id === activeDatabaseId;

                return (
                  <div
                    key={item.meta.id}
                    className={`border rounded-2xl p-5 flex flex-col justify-between transition-all relative ${
                      isActive
                        ? 'bg-slate-800/90 border-emerald-500/80 shadow-lg ring-1 ring-emerald-500/40'
                        : 'bg-slate-800/40 border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`p-2 rounded-xl ${
                              isActive
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-white flex items-center gap-2">
                              <span>{item.meta.name}</span>
                              <span className="text-[10px] font-mono text-slate-400 font-normal">
                                ({item.meta.id})
                              </span>
                            </h4>
                            <p className="text-xs text-emerald-400 font-semibold mt-0.5">
                              {item.meta.companyName || item.meta.name}
                            </p>
                          </div>
                        </div>

                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full shrink-0">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            AKTIF
                          </span>
                        )}
                      </div>

                      {/* Owner Identity */}
                      <div className="mt-3 p-2.5 bg-slate-900/80 rounded-xl border border-slate-700/60 space-y-1 text-xs">
                        <div className="flex items-center gap-2 text-indigo-300 font-semibold">
                          <UserIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          <span className="truncate">
                            Pemilik: <b>{item.meta.ownerName || item.meta.ownerId || 'System'}</b>
                          </span>
                        </div>
                        {item.meta.ownerId && (
                          <div className="text-[10px] text-slate-400 font-mono pl-5 truncate">
                            Email/ID: {item.meta.ownerId}
                          </div>
                        )}
                      </div>

                      {item.meta.description && (
                        <p className="text-xs text-slate-400 mt-2.5 line-clamp-2 italic">
                          "{item.meta.description}"
                        </p>
                      )}

                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-700/60 text-xs">
                        <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-700/40">
                          <span className="text-[10px] text-slate-400 block uppercase font-medium">
                            Akun COA
                          </span>
                          <span className="font-bold text-white font-mono text-sm">
                            {item.accounts.length} Akun
                          </span>
                        </div>

                        <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-700/40">
                          <span className="text-[10px] text-slate-400 block uppercase font-medium">
                            Total Transaksi
                          </span>
                          <span className="font-bold text-emerald-400 font-mono text-sm">
                            {item.transactions.length} Transaksi
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-700/60 text-xs">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        <span>Dibuat: {new Date(item.meta.createdAt).toLocaleDateString('id-ID')}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setInspectTarget(item);
                            setInspectTab('COA');
                          }}
                          className="px-2.5 py-1.5 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 hover:text-white rounded-lg transition-colors border border-indigo-700/50 flex items-center gap-1 text-xs cursor-pointer font-semibold"
                          title="Inspeksi / Lihat Isi Data Database"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspeksi</span>
                        </button>

                        <button
                          onClick={() => handleExportJson(item.meta)}
                          className="p-1.5 text-indigo-300 hover:text-indigo-100 hover:bg-indigo-950/60 rounded-lg transition-colors border border-indigo-800/40"
                          title="Unduh Backup JSON Database"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        {onSelectDatabase && !isActive && (
                          <button
                            onClick={() => {
                              onSelectDatabase(item.meta);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                            title="Ganti ke Database Ini"
                          >
                            Pilih DB
                          </button>
                        )}

                        <button
                          onClick={() => setDeleteTarget(item.meta)}
                          className="p-1.5 text-rose-400 hover:text-rose-200 hover:bg-rose-950/60 border border-rose-800/40 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Database dari Cloud"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-950 px-6 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Menampilkan {filteredItems.length} dari {dbItems.length} total database pengguna</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>

      {/* Inspect Sub-Modal / Drawer */}
      {inspectTarget && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-slate-900 border border-indigo-500/50 text-white rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[88vh] overflow-hidden">
            {/* Inspect Header */}
            <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">
                    Inspeksi Data: {inspectTarget.meta.name}
                  </h4>
                  <p className="text-xs text-indigo-300">
                    Pemilik: {inspectTarget.meta.ownerName || inspectTarget.meta.ownerId} ({inspectTarget.meta.companyName})
                  </p>
                </div>
              </div>

              <button
                onClick={() => setInspectTarget(null)}
                className="p-2 bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inspect Tabs */}
            <div className="bg-slate-950/60 px-6 py-2.5 border-b border-slate-800 flex items-center gap-2 text-xs">
              <button
                onClick={() => setInspectTab('COA')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  inspectTab === 'COA'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Daftar Akun COA ({inspectTarget.accounts.length})</span>
              </button>

              <button
                onClick={() => setInspectTab('TRANSACTIONS')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  inspectTab === 'TRANSACTIONS'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Riwayat Transaksi ({inspectTarget.transactions.length})</span>
              </button>
            </div>

            {/* Inspect Content */}
            <div className="p-5 overflow-y-auto flex-1">
              {inspectTab === 'COA' ? (
                <div className="space-y-3">
                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-bold border-b border-slate-800">
                        <tr>
                          <th className="p-3">Kode</th>
                          <th className="p-3">Nama Akun</th>
                          <th className="p-3">Kategori</th>
                          <th className="p-3">Saldo Normal</th>
                          <th className="p-3 text-right">Saldo Awal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {inspectTarget.accounts.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-slate-500 italic">
                              Belum ada akun terdaftar dalam database ini
                            </td>
                          </tr>
                        ) : (
                          inspectTarget.accounts.map((acc) => (
                            <tr key={acc.id} className="hover:bg-slate-800/40">
                              <td className="p-3 text-emerald-400 font-bold">{acc.code}</td>
                              <td className="p-3 font-sans font-semibold text-white">{acc.name}</td>
                              <td className="p-3">{acc.category}</td>
                              <td className="p-3">{acc.normalBalance}</td>
                              <td className="p-3 text-right text-white">
                                Rp {(acc.initialBalance || 0).toLocaleString('id-ID')}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-bold border-b border-slate-800">
                        <tr>
                          <th className="p-3">Tanggal</th>
                          <th className="p-3">No. Bukti</th>
                          <th className="p-3">Tipe</th>
                          <th className="p-3">Keterangan</th>
                          <th className="p-3 text-right">Nilai</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {inspectTarget.transactions.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-slate-500 italic">
                              Belum ada transaksi dalam database ini
                            </td>
                          </tr>
                        ) : (
                          inspectTarget.transactions.map((trx) => {
                            const totalAmount =
                              trx.transferAmount ||
                              trx.allocations?.reduce((a, c) => a + c.amount, 0) ||
                              trx.journalLines?.reduce((a, c) => a + c.debit, 0) ||
                              0;

                            return (
                              <tr key={trx.id} className="hover:bg-slate-800/40">
                                <td className="p-3 text-slate-400">{trx.date}</td>
                                <td className="p-3 text-amber-300 font-bold">{trx.transactionNo}</td>
                                <td className="p-3">
                                  <span className="px-2 py-0.5 text-[10px] rounded font-bold bg-slate-800 text-slate-200">
                                    {trx.type}
                                  </span>
                                </td>
                                <td className="p-3 font-sans max-w-xs truncate">{trx.description}</td>
                                <td className="p-3 text-right text-emerald-400 font-bold">
                                  Rp {totalAmount.toLocaleString('id-ID')}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Inspect Footer */}
            <div className="bg-slate-950 px-6 py-3 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => handleExportJson(inspectTarget.meta)}
                className="px-3 py-1.5 bg-indigo-900 hover:bg-indigo-800 text-indigo-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Unduh File JSON</span>
              </button>

              <button
                onClick={() => setInspectTarget(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Tutup Inspeksi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/50 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 bg-rose-500/20 text-rose-400 rounded-2xl flex items-center justify-center border border-rose-500/30">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-white">Hapus Database Pengguna Ini?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Anda akan menghapus database <b>{deleteTarget.name}</b> (Milik:{' '}
                <b>{deleteTarget.ownerName || deleteTarget.ownerId}</b>) secara permanen dari Cloud Firestore. Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl border border-slate-700"
              >
                Batal
              </button>
              <button
                onClick={ConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {isDeleting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>Hapus Permanen</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
