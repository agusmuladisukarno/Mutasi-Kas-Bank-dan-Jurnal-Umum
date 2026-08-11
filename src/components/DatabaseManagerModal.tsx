import React, { useState, useRef } from 'react';
import {
  Database,
  Plus,
  CheckCircle2,
  Download,
  Upload,
  Edit,
  Trash2,
  X,
  Building2,
  FileSpreadsheet,
  Calendar,
  AlertCircle,
  Copy,
  Info,
  Server,
  Layers,
  ShieldCheck,
  Crown,
  UserCheck,
  Eye,
  EyeOff,
  User,
} from 'lucide-react';
import { DatabaseMeta, Account, Transaction } from '../types';
import {
  loadDatabases,
  getVisibleDatabases,
  getActiveDatabaseId,
  setActiveDatabaseId,
  createDatabase,
  updateDatabase,
  deleteDatabase,
  exportDatabaseBackup,
  importDatabaseBackup,
  loadAccounts,
  loadTransactions,
  isDeveloperModeActive,
  setDeveloperModeActive,
  getUserOwnerId,
  DEVELOPER_EMAIL,
} from '../utils/storage';
import {
  syncDatabaseMetaToCloud,
  syncDataToCloud,
  deleteDatabaseFromCloud,
} from '../utils/firestoreSync';

interface DatabaseManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDatabaseSwitched: (newDbMeta: DatabaseMeta) => void;
}

export const DatabaseManagerModal: React.FC<DatabaseManagerModalProps> = ({
  isOpen,
  onClose,
  onDatabaseSwitched,
}) => {
  const [isDevMode, setIsDevMode] = useState<boolean>(() => isDeveloperModeActive());
  const [databases, setDatabases] = useState<DatabaseMeta[]>(() => getVisibleDatabases());
  const [activeDbId, setActiveDbId] = useState<string>(() => getActiveDatabaseId());

  // Form states for creating new DB
  const [isCreating, setIsCreating] = useState(false);
  const [newDbName, setNewDbName] = useState('');
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [coaSourceOption, setCoaSourceOption] = useState<'DEFAULT' | 'SAMPLE' | 'COPY'>('DEFAULT');
  const [copySourceDbId, setCopySourceDbId] = useState<string>('');

  // Form states for editing DB
  const [editingDb, setEditingDb] = useState<DatabaseMeta | null>(null);
  const [editName, setEditName] = useState('');
  const [editCompanyName, setEditCompanyName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<DatabaseMeta | null>(null);

  // Status / Error alerts
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // File import ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const refreshData = () => {
    const visible = getVisibleDatabases();
    setDatabases(visible);
    const activeId = getActiveDatabaseId();
    setActiveDbId(activeId);
  };

  const handleToggleDevMode = () => {
    const next = !isDevMode;
    setDeveloperModeActive(next);
    setIsDevMode(next);
    const updated = getVisibleDatabases();
    setDatabases(updated);
    const activeId = getActiveDatabaseId();
    setActiveDbId(activeId);
    setAlertMsg({
      type: 'success',
      text: next
        ? '👑 Mode Pengembang Aktif: Menampilkan seluruh database dari semua pengguna.'
        : '🛡️ Mode Pengguna Terisolasi: Menampilkan hanya database milik Anda.',
    });
    setTimeout(() => setAlertMsg(null), 3500);
  };

  const handleSelectDatabase = (db: DatabaseMeta) => {
    setActiveDatabaseId(db.id);
    setActiveDbId(db.id);
    onDatabaseSwitched(db);
    setAlertMsg({ type: 'success', text: `Berhasil berpindah ke database '${db.name}'` });
    setTimeout(() => setAlertMsg(null), 2500);
  };

  const handleOpenCreateForm = () => {
    setIsCreating(true);
    setEditingDb(null);
    setNewDbName('');
    setNewCompanyName('');
    setNewDescription('');
    setCoaSourceOption('DEFAULT');
    setCopySourceDbId(databases[0]?.id || '');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDbName.trim()) {
      setAlertMsg({ type: 'error', text: 'Nama Database Wajib Diisi!' });
      return;
    }

    try {
      const created = createDatabase({
        name: newDbName,
        companyName: newCompanyName || newDbName,
        description: newDescription,
        copyCoaFromDbId: coaSourceOption === 'COPY' ? copySourceDbId : undefined,
        includeSampleTransactions: coaSourceOption === 'SAMPLE',
      });

      // Sync to Cloud
      syncDatabaseMetaToCloud(created);
      const accs = loadAccounts(created.id);
      const trxs = loadTransactions(created.id);
      syncDataToCloud(created.id, accs, trxs);

      refreshData();
      setIsCreating(false);
      handleSelectDatabase(created);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err?.message || 'Gagal membuat database baru.' });
    }
  };

  const handleOpenEditForm = (db: DatabaseMeta) => {
    setEditingDb(db);
    setIsCreating(false);
    setEditName(db.name);
    setEditCompanyName(db.companyName || '');
    setEditDescription(db.description || '');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDb) return;
    if (!editName.trim()) {
      setAlertMsg({ type: 'error', text: 'Nama Database Wajib Diisi!' });
      return;
    }

    const updated = updateDatabase(editingDb.id, {
      name: editName,
      companyName: editCompanyName,
      description: editDescription,
    });

    if (updated) {
      syncDatabaseMetaToCloud(updated);
      refreshData();
      setEditingDb(null);
      if (updated.id === activeDbId) {
        onDatabaseSwitched(updated);
      }
      setAlertMsg({ type: 'success', text: 'Informasi database berhasil diperbarui.' });
      setTimeout(() => setAlertMsg(null), 2500);
    }
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    try {
      deleteDatabase(deleteTarget.id);
      deleteDatabaseFromCloud(deleteTarget.id);
      refreshData();
      const newActiveMeta = getVisibleDatabases().find((d) => d.id === getActiveDatabaseId()) || getVisibleDatabases()[0];
      if (newActiveMeta) {
        onDatabaseSwitched(newActiveMeta);
      }
      setDeleteTarget(null);
      setAlertMsg({ type: 'success', text: `Database '${deleteTarget.name}' berhasil dihapus.` });
      setTimeout(() => setAlertMsg(null), 2500);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Gagal menghapus database.' });
    }
  };

  const handleExportJson = (db: DatabaseMeta) => {
    try {
      const backup = exportDatabaseBackup(db.id);
      const jsonStr = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const sanitizedName = db.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
      const dateStr = new Date().toISOString().split('T')[0];
      a.href = url;
      a.download = `backup_db_${sanitizedName}_${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setAlertMsg({ type: 'success', text: `File backup '${a.download}' berhasil diunduh.` });
      setTimeout(() => setAlertMsg(null), 3000);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: 'Gagal mengeksport database.' });
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const payload = JSON.parse(content);
        const importedMeta = importDatabaseBackup(payload);
        syncDatabaseMetaToCloud(importedMeta);
        syncDataToCloud(importedMeta.id, payload.accounts || [], payload.transactions || []);
        refreshData();
        handleSelectDatabase(importedMeta);
        setAlertMsg({
          type: 'success',
          text: `Database '${importedMeta.name}' berhasil diimpor & diaktifkan!`,
        });
      } catch (err: any) {
        setAlertMsg({
          type: 'error',
          text: 'Format file JSON tidak valid atau rusak.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-slate-800 border border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col text-white shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 border-b border-slate-700/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-xl">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Pengelola Multi-Database & Perusahaan</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold px-2 py-0.5 rounded-full border border-emerald-500/30 uppercase">
                  Multi-Tenant
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Pilih database aktif, buat database baru untuk entitas/cabang lain, atau backup/restore file JSON.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Developer Access & Isolation Control Banner */}
          <div
            className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-3 transition-all ${
              isDevMode
                ? 'bg-amber-950/40 border-amber-500/50 text-amber-200 shadow-amber-950/20'
                : 'bg-indigo-950/40 border-indigo-500/40 text-indigo-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-xl border shrink-0 ${
                  isDevMode
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                    : 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400'
                }`}
              >
                {isDevMode ? <Crown className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">
                    {isDevMode
                      ? 'Mode Pengembang (Super Admin Access)'
                      : 'Sistem Terisolasi Multi-Tenant'}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border uppercase ${
                      isDevMode
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}
                  >
                    {isDevMode ? 'Akses Pengembang' : 'Terisolasi Aman'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {isDevMode
                    ? 'Sebagai Pengembang (srimuladi.agus@gmail.com), Anda dapat memantau & mengelola SEMUA database yang dibuat oleh seluruh pengguna aplikasi.'
                    : 'Sistem multi-tenant aktif: Pengguna biasa hanya dapat melihat database buatan mereka sendiri. Database milik pengguna lain dan database sampel pengembang tidak akan dimunculkan.'}
                </p>
              </div>
            </div>

            <button
              onClick={handleToggleDevMode}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer shadow-md ${
                isDevMode
                  ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400/50'
                  : 'bg-slate-700 hover:bg-slate-600 text-slate-200 border-slate-600'
              }`}
            >
              {isDevMode ? (
                <>
                  <Eye className="w-4 h-4 text-amber-200" />
                  <span>Mode Pengembang (Aktif)</span>
                </>
              ) : (
                <>
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>Akses Pengembang</span>
                </>
              )}
            </button>
          </div>

          {/* Alert Message */}
          {alertMsg && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-150 ${
                alertMsg.type === 'success'
                  ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-800 text-rose-300'
              }`}
            >
              {alertMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{alertMsg.text}</span>
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3.5 border border-slate-700/60 rounded-xl">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>Total Database Terdaftar:</span>
              <span className="font-bold font-mono text-emerald-400">{databases.length} Database</span>
              <span className="ml-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Tersinkron Cloud Live
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportFileChange}
                accept=".json"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold rounded-lg transition-all border border-slate-600 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-400" />
                <span>Impor Database (.JSON)</span>
              </button>

              {!isCreating && (
                <button
                  onClick={handleOpenCreateForm}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-md cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Database Baru</span>
                </button>
              )}
            </div>
          </div>

          {/* Create Form Section */}
          {isCreating && (
            <form
              onSubmit={handleCreateSubmit}
              className="bg-slate-900 border border-emerald-500/40 rounded-xl p-5 space-y-4 shadow-xl animate-in slide-in-from-top-2 duration-200"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  <span>Tambah Database / Perusahaan Baru</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Nama Database <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={newDbName}
                    onChange={(e) => setNewDbName(e.target.value)}
                    placeholder="misal: Toko Cabang Bandung 2026"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Nama Perusahaan / Entitas
                  </label>
                  <input
                    type="text"
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    placeholder="misal: CV Maju Bersama"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Deskripsi / Catatan Pembukuan
                </label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="misal: Pembukuan khusus unit usaha katering"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">
                  Opsi Inisialisasi COA (Bagan Akun)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label
                    onClick={() => setCoaSourceOption('DEFAULT')}
                    className={`p-3 border rounded-xl text-left cursor-pointer transition-all ${
                      coaSourceOption === 'DEFAULT'
                        ? 'bg-emerald-950/60 border-emerald-500 text-white'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-bold text-xs">COA Standar</div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Template bagan akun standar akuntansi umum.
                    </div>
                  </label>

                  <label
                    onClick={() => setCoaSourceOption('SAMPLE')}
                    className={`p-3 border rounded-xl text-left cursor-pointer transition-all ${
                      coaSourceOption === 'SAMPLE'
                        ? 'bg-emerald-950/60 border-emerald-500 text-white'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-bold text-xs">Termasuk Transaksi Sample</div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Mengisi transaksi demo awal untuk keperluan uji coba.
                    </div>
                  </label>

                  <label
                    onClick={() => setCoaSourceOption('COPY')}
                    className={`p-3 border rounded-xl text-left cursor-pointer transition-all ${
                      coaSourceOption === 'COPY'
                        ? 'bg-emerald-950/60 border-emerald-500 text-white'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1">
                      <Copy className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Duplikat COA Exist</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Salin daftar akun dari database lain tanpa riwayat transaksi.
                    </div>
                  </label>
                </div>
              </div>

              {coaSourceOption === 'COPY' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Pilih Database Sumber COA
                  </label>
                  <select
                    value={copySourceDbId}
                    onChange={(e) => setCopySourceDbId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {databases.map((db) => (
                      <option key={db.id} value={db.id}>
                        {db.name} ({db.companyName || 'Tanpa Perusahaan'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors shadow-md"
                >
                  Simpan & Buat Database
                </button>
              </div>
            </form>
          )}

          {/* Edit Form Section */}
          {editingDb && (
            <form
              onSubmit={handleEditSubmit}
              className="bg-slate-900 border border-indigo-500/40 rounded-xl p-5 space-y-4 shadow-xl animate-in slide-in-from-top-2 duration-200"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-indigo-400 flex items-center gap-2">
                  <Edit className="w-4 h-4" />
                  <span>Ubah Informasi Database: {editingDb.name}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingDb(null)}
                  className="text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Nama Database <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Nama Perusahaan / Entitas
                  </label>
                  <input
                    type="text"
                    value={editCompanyName}
                    onChange={(e) => setEditCompanyName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Deskripsi / Catatan Pembukuan
                </label>
                <input
                  type="text"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingDb(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          )}

          {/* Database Cards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {databases.map((db) => {
              const isActive = db.id === activeDbId;
              const accs = loadAccounts(db.id);
              const trxs = loadTransactions(db.id);

              return (
                <div
                  key={db.id}
                  className={`border rounded-2xl p-5 flex flex-col justify-between transition-all relative ${
                    isActive
                      ? 'bg-slate-800/90 border-emerald-500/80 shadow-lg ring-1 ring-emerald-500/30'
                      : 'bg-slate-800/40 border-slate-700/80 hover:border-slate-600'
                  }`}
                >
                  {/* Card Header */}
                  <div>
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
                          <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                            <span>{db.name}</span>
                          </h4>
                          <p className="text-xs text-emerald-400 font-semibold mt-0.5">
                            {db.companyName || db.name}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            {db.ownerId === 'developer' || db.id === 'db-default' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                <Crown className="w-3 h-3 text-amber-400" />
                                Milik: Pengembang System
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                <User className="w-3 h-3 text-indigo-400" />
                                Milik: {db.ownerId === getUserOwnerId() ? 'Saya (Anda)' : db.ownerName || db.ownerId}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {isActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full shrink-0">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          DATABASE AKTIF
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSelectDatabase(db)}
                          className="px-3 py-1 bg-slate-700 hover:bg-emerald-600 text-slate-200 hover:text-white text-xs font-semibold rounded-lg transition-all border border-slate-600 cursor-pointer shrink-0"
                        >
                          Pilih Database
                        </button>
                      )}
                    </div>

                    {db.description && (
                      <p className="text-xs text-slate-400 mt-2.5 line-clamp-2">
                        {db.description}
                      </p>
                    )}

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-700/60 text-xs">
                      <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-700/40">
                        <span className="text-[10px] text-slate-400 block uppercase font-medium">
                          Total Akun (COA)
                        </span>
                        <span className="font-bold text-white font-mono text-sm">
                          {accs.length} Akun
                        </span>
                      </div>

                      <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-700/40">
                        <span className="text-[10px] text-slate-400 block uppercase font-medium">
                          Total Transaksi
                        </span>
                        <span className="font-bold text-emerald-400 font-mono text-sm">
                          {trxs.length} Transaksi
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-700/60 text-xs">
                    <span className="text-[10px] text-slate-500 font-mono">
                      Update: {new Date(db.updatedAt).toLocaleDateString('id-ID')}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleExportJson(db)}
                        className="p-1.5 text-indigo-300 hover:text-indigo-100 hover:bg-indigo-950/60 rounded-lg transition-colors border border-indigo-800/40"
                        title="Backup / Unduh File JSON"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleOpenEditForm(db)}
                        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors border border-slate-700"
                        title="Ubah Nama / Info"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>

                      {databases.length > 1 && (
                        <button
                          onClick={() => setDeleteTarget(db)}
                          disabled={isActive}
                          className={`p-1.5 rounded-lg transition-colors border ${
                            isActive
                              ? 'text-slate-600 border-slate-800 cursor-not-allowed opacity-50'
                              : 'text-rose-400 hover:text-rose-200 hover:bg-rose-950/60 border-rose-800/40 cursor-pointer'
                          }`}
                          title={isActive ? 'Database aktif tidak dapat dihapus' : 'Hapus Database'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-900 border-t border-slate-700/80 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-emerald-400" />
            <span>Setiap database memiliki pembukuan, COA, dan jurnal terpisah secara independen.</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2 bg-rose-500/10 rounded-xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Konfirmasi Hapus Database</h3>
            </div>

            <p className="text-xs text-slate-300">
              Apakah Anda yakin ingin menghapus database <span className="font-bold text-white">{deleteTarget.name}</span> ({deleteTarget.companyName})?
            </p>

            <div className="p-3 bg-rose-950/80 border border-rose-800/80 rounded-xl text-rose-200 text-xs">
              ⚠️ Seluruh data akun (COA) dan seluruh transaksi pada database ini akan dihapus permanen.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-700">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
