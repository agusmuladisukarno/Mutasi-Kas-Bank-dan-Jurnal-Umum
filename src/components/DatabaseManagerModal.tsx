import React, { useState, useEffect, useRef } from 'react';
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
  RotateCcw,
  Archive,
  Clock,
  Sparkles,
  Users,
  UserPlus,
  Shield,
  Lock,
  UserMinus,
} from 'lucide-react';
import { DatabaseMeta, Account, Transaction } from '../types';
import { ImportViewersModal } from './ImportViewersModal';
import {
  loadDatabases,
  getVisibleDatabases,
  getTrashDatabases,
  getActiveDatabaseId,
  setActiveDatabaseId,
  createDatabase,
  updateDatabase,
  softDeleteDatabase,
  restoreDatabaseFromTrash,
  permanentlyDeleteDatabase,
  exportDatabaseBackup,
  importDatabaseBackup,
  loadAccounts,
  loadTransactions,
  isDeveloperModeActive,
  setDeveloperModeActive,
  getUserOwnerId,
  getCurrentUserEmail,
  DEVELOPER_EMAIL,
  isUserDatabaseOwner,
  isUserDatabaseAdmin,
  isUserDatabaseViewer,
  getUserRoleInDatabase,
  canUserDeleteDatabase,
  canUserManageAdmins,
  addAdminToDatabase,
  removeAdminFromDatabase,
  addViewerToDatabase,
  removeViewerFromDatabase,
  updateViewerRoleInDatabase,
  getViewerRoleForUser,
} from '../utils/storage';
import { isDeveloperOrEditor } from '../utils/billingStorage';
import {
  syncDatabaseMetaToCloud,
  syncDataToCloud,
  deleteDatabaseFromCloud,
} from '../utils/firestoreSync';

interface DatabaseManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDatabaseSwitched: (newDbMeta: DatabaseMeta) => void;
  allDatabases?: DatabaseMeta[];
}

export const DatabaseManagerModal: React.FC<DatabaseManagerModalProps> = ({
  isOpen,
  onClose,
  onDatabaseSwitched,
  allDatabases,
}) => {
  const [isDevMode, setIsDevMode] = useState<boolean>(() => isDeveloperModeActive());
  const [databases, setDatabases] = useState<DatabaseMeta[]>(() => getVisibleDatabases());
  const [trashDatabases, setTrashDatabases] = useState<DatabaseMeta[]>(() => getTrashDatabases());
  const [activeDbId, setActiveDbId] = useState<string>(() => getActiveDatabaseId());
  const [activeModalTab, setActiveModalTab] = useState<'ACTIVE' | 'TRASH'>('ACTIVE');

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

  // Delete confirmations
  const [deleteTarget, setDeleteTarget] = useState<DatabaseMeta | null>(null); // Soft Delete (Trash)
  const [permDeleteTarget, setPermDeleteTarget] = useState<DatabaseMeta | null>(null); // Permanent Delete

  // Status / Error alerts
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Multi-User Access Management State
  const [managingAdminsDb, setManagingAdminsDb] = useState<DatabaseMeta | null>(null);
  const [newAdminEmail, setNewAdminEmail] = useState<string>('');
  const [selectedShareRole, setSelectedShareRole] = useState<'ADMIN' | 'VIEWER'>('VIEWER');
  const [selectedViewerRole, setSelectedViewerRole] = useState<string>('Dewan Pengawas');
  const [customViewerRole, setCustomViewerRole] = useState<string>('');
  const [editingViewerEmail, setEditingViewerEmail] = useState<string | null>(null);
  const [editingRoleValue, setEditingRoleValue] = useState<string>('Dewan Pengawas');
  const [editingCustomRole, setEditingCustomRole] = useState<string>('');
  const [adminError, setAdminError] = useState<string>('');
  const [adminSuccess, setAdminSuccess] = useState<string>('');
  const [confirmRemoveMember, setConfirmRemoveMember] = useState<{ email: string; role: 'ADMIN' | 'VIEWER'; roleTitle?: string } | null>(null);
  const [isImportViewersOpen, setIsImportViewersOpen] = useState(false);

  // File import ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshData = () => {
    const visible = getVisibleDatabases();
    setDatabases(visible);
    const trash = getTrashDatabases();
    setTrashDatabases(trash);
    const activeId = getActiveDatabaseId();
    setActiveDbId(activeId);
  };

  useEffect(() => {
    if (isOpen) {
      refreshData();
    }
  }, [isOpen, allDatabases]);

  if (!isOpen) return null;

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

  // Access Roles Management Handlers (Administrator & Penglihat)
  const handleOpenManageAdmins = (dbMeta: DatabaseMeta) => {
    setManagingAdminsDb(dbMeta);
    setNewAdminEmail('');
    setSelectedShareRole('VIEWER');
    setSelectedViewerRole('Dewan Pengawas');
    setCustomViewerRole('');
    setEditingViewerEmail(null);
    setAdminError('');
    setAdminSuccess('');
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingAdminsDb) return;
    setAdminError('');
    setAdminSuccess('');

    // Strict Permission Check: Only Owner and Admin can add members
    if (!canUserManageAdmins(managingAdminsDb, getCurrentUserEmail())) {
      setAdminError('Akses Ditolak: Hanya Pemilik (Owner) dan Administrator yang berwenang menambahkan akun penglihat atau administrator.');
      return;
    }

    const emailClean = newAdminEmail.trim().toLowerCase();
    if (!emailClean) {
      setAdminError('Silakan masukkan alamat email yang valid.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailClean)) {
      setAdminError('Format email tidak valid (contoh: user@gmail.com).');
      return;
    }

    const ownerEmail = (managingAdminsDb.ownerId || '').trim().toLowerCase();
    if (emailClean === ownerEmail) {
      setAdminError('Email ini adalah Pemilik Database. Pemilik sudah memiliki akses penuh.');
      return;
    }

    const currentAdmins = (managingAdminsDb.adminEmails || []).map((em) => em.trim().toLowerCase());
    const currentViewers = (managingAdminsDb.viewerEmails || []).map((em) => em.trim().toLowerCase());

    if (selectedShareRole === 'ADMIN' && currentAdmins.includes(emailClean)) {
      setAdminError('Email ini sudah terdaftar sebagai Administrator pada database ini.');
      return;
    }
    if (selectedShareRole === 'VIEWER' && currentViewers.includes(emailClean)) {
      setAdminError('Email ini sudah terdaftar sebagai Penglihat (Viewer) pada database ini.');
      return;
    }

    const finalViewerRole = selectedViewerRole === 'KUSTOM'
      ? (customViewerRole.trim() || 'Pengawas')
      : selectedViewerRole;

    const updated = selectedShareRole === 'ADMIN'
      ? addAdminToDatabase(managingAdminsDb.id, emailClean)
      : addViewerToDatabase(managingAdminsDb.id, emailClean, finalViewerRole);

    if (updated) {
      syncDatabaseMetaToCloud(updated);
      refreshData();
      setManagingAdminsDb(updated);
      setNewAdminEmail('');
      setCustomViewerRole('');
      const roleLabel = selectedShareRole === 'ADMIN' ? 'Administrator' : `Penglihat (${finalViewerRole})`;
      setAdminSuccess(`Akun '${emailClean}' berhasil ditambahkan sebagai ${roleLabel}!`);
      setTimeout(() => setAdminSuccess(''), 3500);
    } else {
      setAdminError(`Gagal menambahkan peran.`);
    }
  };

  const handleStartEditViewerRole = (email: string) => {
    if (!managingAdminsDb) return;
    if (!canUserManageAdmins(managingAdminsDb, getCurrentUserEmail())) {
      setAdminError('Akses Ditolak: Hanya Pemilik dan Administrator yang berwenang mengubah peran penglihat.');
      return;
    }
    const currentRole = getViewerRoleForUser(managingAdminsDb, email);
    setEditingViewerEmail(email);
    const isStandard = ['Dewan Pengawas', 'Auditor Independen', 'Pengurus Organisasi', 'Mitra', 'Anggota', 'Manajer Keuangan', 'Staff Akuntansi', 'Komisaris', 'Direktur', 'Staff Reviewer'].includes(currentRole);
    if (isStandard) {
      setEditingRoleValue(currentRole);
      setEditingCustomRole('');
    } else {
      setEditingRoleValue('KUSTOM');
      setEditingCustomRole(currentRole);
    }
  };

  const handleSaveViewerRole = (email: string) => {
    if (!managingAdminsDb) return;
    if (!canUserManageAdmins(managingAdminsDb, getCurrentUserEmail())) {
      setAdminError('Akses Ditolak: Hanya Pemilik dan Administrator yang berwenang mengubah peran penglihat.');
      return;
    }
    const finalRole = editingRoleValue === 'KUSTOM'
      ? (editingCustomRole.trim() || 'Pengawas')
      : editingRoleValue;

    const updated = updateViewerRoleInDatabase(managingAdminsDb.id, email, finalRole);
    if (updated) {
      syncDatabaseMetaToCloud(updated);
      refreshData();
      setManagingAdminsDb(updated);
      setEditingViewerEmail(null);
      setAdminSuccess(`Peran untuk '${email}' berhasil diperbarui menjadi '${finalRole}'!`);
      setTimeout(() => setAdminSuccess(''), 3500);
    }
  };

  const handleRemoveAdmin = (emailToRemove: string) => {
    if (!managingAdminsDb) return;
    if (!canUserManageAdmins(managingAdminsDb, getCurrentUserEmail())) {
      setAdminError('Akses Ditolak: Hanya Pemilik dan Administrator yang berwenang mencabut akses pengguna.');
      return;
    }
    setConfirmRemoveMember({
      email: emailToRemove,
      role: 'ADMIN',
      roleTitle: 'Administrator',
    });
  };

  const handleRemoveViewer = (emailToRemove: string) => {
    if (!managingAdminsDb) return;
    if (!canUserManageAdmins(managingAdminsDb, getCurrentUserEmail())) {
      setAdminError('Akses Ditolak: Hanya Pemilik dan Administrator yang berwenang mencabut akses pengguna.');
      return;
    }
    const roleTitle = getViewerRoleForUser(managingAdminsDb, emailToRemove) || 'Penglihat';
    setConfirmRemoveMember({
      email: emailToRemove,
      role: 'VIEWER',
      roleTitle,
    });
  };

  const executeRemoveMember = () => {
    if (!managingAdminsDb || !confirmRemoveMember) return;
    const { email, role } = confirmRemoveMember;
    try {
      if (role === 'ADMIN') {
        const updated = removeAdminFromDatabase(managingAdminsDb.id, email);
        if (updated) {
          syncDatabaseMetaToCloud(updated);
          refreshData();
          setManagingAdminsDb(updated);
          setAdminSuccess(`Akses Administrator untuk '${email}' berhasil dicabut.`);
          setTimeout(() => setAdminSuccess(''), 3500);
        }
      } else {
        const updated = removeViewerFromDatabase(managingAdminsDb.id, email);
        if (updated) {
          syncDatabaseMetaToCloud(updated);
          refreshData();
          setManagingAdminsDb(updated);
          setAdminSuccess(`Akses Penglihat (${confirmRemoveMember.roleTitle || 'Viewer'}) untuk '${email}' berhasil dicabut.`);
          setTimeout(() => setAdminSuccess(''), 3500);
        }
      }
    } catch (err: any) {
      setAdminError(err?.message || 'Gagal mencabut hak akses pengguna.');
    } finally {
      setConfirmRemoveMember(null);
    }
  };

  // Soft Delete Handler (Move to Trash)
  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    try {
      const nowIso = new Date().toISOString();
      softDeleteDatabase(deleteTarget.id);
      syncDatabaseMetaToCloud({
        ...deleteTarget,
        isDeleted: true,
        deletedAt: nowIso,
      });
      refreshData();
      const newActiveMeta = getVisibleDatabases().find((d) => d.id === getActiveDatabaseId()) || getVisibleDatabases()[0];
      if (newActiveMeta) {
        onDatabaseSwitched(newActiveMeta);
      }
      setDeleteTarget(null);
      setAlertMsg({ type: 'success', text: `Database '${deleteTarget.name}' telah dipindahkan ke Keranjang Sampah (tersimpan 30 hari).` });
      setTimeout(() => setAlertMsg(null), 3000);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Gagal memindahkan database ke keranjang sampah.' });
    }
  };

  // Restore Handler (From Trash to Active)
  const handleRestoreFromTrash = (dbMeta: DatabaseMeta) => {
    try {
      restoreDatabaseFromTrash(dbMeta.id);
      syncDatabaseMetaToCloud({
        ...dbMeta,
        isDeleted: false,
        deletedAt: undefined,
      });
      refreshData();
      setAlertMsg({ type: 'success', text: `Database '${dbMeta.name}' berhasil dipulihkan dari keranjang sampah!` });
      setTimeout(() => setAlertMsg(null), 3000);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: 'Gagal memulihkan database.' });
    }
  };

  // Permanent Delete Handler
  const handlePermanentDeleteConfirm = () => {
    if (!permDeleteTarget) return;
    try {
      permanentlyDeleteDatabase(permDeleteTarget.id);
      deleteDatabaseFromCloud(permDeleteTarget.id);
      refreshData();
      setPermDeleteTarget(null);
      setAlertMsg({ type: 'success', text: `Database '${permDeleteTarget.name}' telah dihapus permanen.` });
      setTimeout(() => setAlertMsg(null), 3000);
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: 'Gagal menghapus database secara permanen.' });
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
                <span>Pembukuan Badan Usaha Badan Hukum dan Organisasi</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold px-2 py-0.5 rounded-full border border-emerald-500/30 uppercase">
                  MULTI-TENANT
                </span>
              </h2>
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
          {/* Developer Access Control Banner - Only shown when Dev Mode is active or for Developer user */}
          {isDevMode ? (
            <div className="p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-3 transition-all bg-amber-950/40 border-amber-500/50 text-amber-200 shadow-amber-950/20">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl border shrink-0 bg-amber-500/20 border-amber-500/40 text-amber-400">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">
                      Mode Pengembang (Super Admin Access)
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full border uppercase bg-amber-500/20 text-amber-300 border-amber-500/40">
                      Akses Pengembang
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Sebagai Pengembang ({DEVELOPER_EMAIL}), Anda dapat memantau & mengelola SEMUA database yang dibuat oleh seluruh pengguna aplikasi.
                  </p>
                </div>
              </div>

              <button
                onClick={handleToggleDevMode}
                className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer shadow-md bg-amber-600 hover:bg-amber-500 text-white border-amber-400/50"
              >
                <Eye className="w-4 h-4 text-amber-200" />
                <span>Keluar Mode Pengembang</span>
              </button>
            </div>
          ) : isDeveloperOrEditor(getCurrentUserEmail()) ? (
            <div className="p-3.5 rounded-xl border flex items-center justify-between gap-3 bg-slate-900/60 border-slate-700/60 text-slate-300">
              <div className="flex items-center gap-2.5 text-xs font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Akun Pengembang ({getCurrentUserEmail()})</span>
              </div>
              <button
                onClick={handleToggleDevMode}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border-amber-500/40"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>Aktifkan Mode Pengembang</span>
              </button>
            </div>
          ) : null}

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

          {/* Tab Navigation: Database Aktif vs Keranjang Sampah */}
          <div className="flex items-center gap-2 border-b border-slate-700/80 pb-3">
            <button
              onClick={() => setActiveModalTab('ACTIVE')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeModalTab === 'ACTIVE'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Database className="w-4 h-4 text-emerald-300" />
              <span>Database Aktif</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                {databases.length}
              </span>
            </button>

            <button
              onClick={() => setActiveModalTab('TRASH')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeModalTab === 'TRASH'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Trash2 className="w-4 h-4 text-rose-300" />
              <span>Keranjang Sampah</span>
              {trashDatabases.length > 0 ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-950 text-rose-300 border border-rose-500/30 font-extrabold animate-pulse">
                  {trashDatabases.length}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-500">
                  0
                </span>
              )}
            </button>
          </div>
          {activeModalTab === 'TRASH' ? (
            /* TRASH TAB CONTENT */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 bg-rose-950/40 p-3.5 border border-rose-800/60 rounded-xl text-xs text-rose-200">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    Database di Keranjang Sampah tersimpan selama <strong>30 hari</strong> sebelum terhapus permanen secara otomatis.
                  </span>
                </div>
                <span className="font-bold font-mono text-rose-300 shrink-0 px-2 py-1 bg-rose-900/60 rounded-lg border border-rose-700/60">
                  {trashDatabases.length} Database Sampah
                </span>
              </div>

              {trashDatabases.length === 0 ? (
                <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-8 text-center shadow-xl space-y-4 my-2">
                  <div className="w-16 h-16 bg-rose-500/10 text-rose-400 rounded-2xl border border-rose-500/30 flex items-center justify-center mx-auto shadow-inner">
                    <Trash2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">Keranjang Sampah Kosong</h3>
                    <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                      Tidak ada database yang sedang berada di keranjang sampah. Database yang Anda hapus akan tersimpan di sini selama 30 hari sebelum dihapus permanen.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {trashDatabases.map((db) => {
                    const accs = loadAccounts(db.id);
                    const trxs = loadTransactions(db.id);
                    const deletedMs = db.deletedAt ? new Date(db.deletedAt).getTime() : Date.now();
                    const daysInTrash = Math.floor((Date.now() - deletedMs) / (1000 * 60 * 60 * 24));
                    const daysRemaining = Math.max(0, 30 - daysInTrash);

                    return (
                      <div
                        key={db.id}
                        className="bg-slate-800/40 border border-rose-800/60 hover:border-rose-500/80 rounded-2xl p-5 flex flex-col justify-between transition-all relative"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/40">
                                <Archive className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                                  <span>{db.name}</span>
                                </h4>
                                <p className="text-xs text-rose-300 font-semibold mt-0.5">
                                  {db.companyName || db.name}
                                </p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-200 border border-rose-500/30">
                                    <User className="w-3 h-3 text-rose-300" />
                                    Milik: {db.ownerId === getUserOwnerId() ? 'Saya (Anda)' : db.ownerName || db.ownerId}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40 rounded-full shrink-0">
                              <Clock className="w-3 h-3 text-rose-400" />
                              Sisa {daysRemaining} Hari
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 mt-3 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60 text-[11px]">
                            <Clock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            <span className="text-slate-400 font-medium">Dihapus Tgl:</span>
                            <span className="font-bold text-rose-300">
                              {db.deletedAt ? new Date(db.deletedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Baru Saja'}
                            </span>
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
                              <span className="font-bold text-rose-400 font-mono text-sm">
                                {trxs.length} Transaksi
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-700/60 text-xs">
                          <button
                            onClick={() => handleRestoreFromTrash(db)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition-all shadow-md cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Pulihkan Database</span>
                          </button>

                          <button
                            onClick={() => setPermDeleteTarget(db)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 hover:text-white font-bold text-xs rounded-lg transition-all border border-rose-800/80 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus Permanen</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* ACTIVE TAB CONTENT */
            <>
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
                  {(isDevMode || isDeveloperOrEditor(getCurrentUserEmail())) && (
                    <>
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
                    </>
                  )}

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
              {databases.length === 0 ? (
                <div className="bg-slate-900/90 border border-emerald-500/40 rounded-2xl p-8 text-center shadow-xl space-y-4 my-2 animate-in fade-in zoom-in duration-300">
                  <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30 flex items-center justify-center mx-auto shadow-inner">
                    <Building2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">Belum Ada Database Pembukuan</h3>
                    <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                      {isDevMode || isDeveloperOrEditor(getCurrentUserEmail())
                        ? 'Selamat datang! Anda belum memiliki database pembukuan. Silakan buat database baru sesuai entitas/perusahaan Anda atau impor file JSON untuk memulai.'
                        : 'Selamat datang! Anda belum memiliki database pembukuan. Silakan buat database baru sesuai entitas/perusahaan Anda untuk memulai pembukuan.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      onClick={handleOpenCreateForm}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer border border-emerald-400/40 active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Buat Database Baru Pertama Anda</span>
                    </button>
                    {(isDevMode || isDeveloperOrEditor(getCurrentUserEmail())) && (
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold text-xs rounded-xl border border-slate-600 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                      >
                        <Upload className="w-4 h-4 text-indigo-400" />
                        <span>Impor File Backup (.JSON)</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {databases.map((db) => {
                    const isActive = db.id === activeDbId;
                    const accs = loadAccounts(db.id);
                    const trxs = loadTransactions(db.id);
                    const isOwner = isUserDatabaseOwner(db, getCurrentUserEmail());
                    const isAdmin = isUserDatabaseAdmin(db, getCurrentUserEmail());
                    const isViewer = isUserDatabaseViewer(db, getCurrentUserEmail());
                    const canDelete = canUserDeleteDatabase(db, getCurrentUserEmail());
                    const adminCount = db.adminEmails?.length || 0;
                    const viewerCount = db.viewerEmails?.length || 0;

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

                                {/* Role & Ownership Badges */}
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                  {db.ownerId === 'developer' || db.id === 'db-default' ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                      <Crown className="w-3 h-3 text-amber-400" />
                                      Pengembang System
                                    </span>
                                  ) : isOwner ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                      <Crown className="w-3 h-3 text-amber-400" />
                                      Peran: Pemilik (Owner)
                                    </span>
                                  ) : isAdmin ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/40">
                                      <Shield className="w-3 h-3 text-blue-400" />
                                      Peran: Administrator
                                    </span>
                                  ) : isViewer ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                      <Eye className="w-3 h-3 text-emerald-400" />
                                      Peran: Penglihat (Viewer)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-700 text-slate-300 border border-slate-600">
                                      <User className="w-3 h-3 text-slate-400" />
                                      {db.ownerName || db.ownerId}
                                    </span>
                                  )}

                                  {/* Owner label if user is admin or viewer */}
                                  {(isAdmin || isViewer) && (
                                    <span className="text-[10px] text-slate-400">
                                      (Milik: {db.ownerName || db.ownerId})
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

                          {/* Multi-User Collaboration Row */}
                          <div className="flex items-center justify-between gap-2 mt-3 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60 text-[11px]">
                            <div className="flex items-center gap-1.5 text-slate-300">
                              <Users className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span className="text-slate-400 font-medium">Akses Tim:</span>
                              <span className="font-bold text-white text-[10px] sm:text-[11px]">
                                1 Pemilik{adminCount > 0 ? `, ${adminCount} Admin` : ''}{viewerCount > 0 ? `, ${viewerCount} Penglihat` : ''}
                              </span>
                            </div>
                            {canUserManageAdmins(db, getCurrentUserEmail()) ? (
                              <button
                                onClick={() => handleOpenManageAdmins(db)}
                                className="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white rounded-lg text-[10px] font-bold border border-indigo-500/40 transition-colors flex items-center gap-1 cursor-pointer active:scale-95"
                                title="Kelola Akun Akses (Hanya Pemilik & Administrator)"
                              >
                                <Users className="w-3 h-3 text-indigo-300" />
                                <span>Kelola Akses</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => handleOpenManageAdmins(db)}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-semibold border border-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
                                title="Lihat Daftar Tim (Mode Penglihat - Penambahan akun dikunci)"
                              >
                                <Eye className="w-3 h-3 text-slate-400" />
                                <span>Lihat Tim</span>
                              </button>
                            )}
                          </div>

                          {/* Database Billing Subscription Badge */}
                          <div className="flex items-center gap-1.5 mt-2 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60 text-[11px]">
                            <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="text-slate-400 font-medium">Tagihan Billing:</span>
                            {db.subscriptionActiveUntil ? (
                              <span className="font-bold text-amber-300">
                                s/d {new Date(db.subscriptionActiveUntil).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            ) : (
                              <span className="font-bold text-emerald-400">Trial (30 Hari)</span>
                            )}
                            <span className="ml-auto px-1.5 py-0.2 text-[9px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded uppercase">
                              {db.subscriptionStatus || 'AKTIF'}
                            </span>
                          </div>

                          {db.description && (
                            <p className="text-xs text-slate-400 mt-2.5 line-clamp-2">
                              {db.description}
                            </p>
                          )}

                          {/* Stats */}
                          <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-700/60 text-xs">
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
                              className="p-1.5 text-indigo-300 hover:text-indigo-100 hover:bg-indigo-950/60 rounded-lg transition-colors border border-indigo-800/40 cursor-pointer"
                              title="Backup / Unduh File JSON"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleOpenEditForm(db)}
                              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors border border-slate-700 cursor-pointer"
                              title="Ubah Nama / Info"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            {canDelete ? (
                              <button
                                onClick={() => setDeleteTarget(db)}
                                className="p-1.5 rounded-lg transition-colors border text-rose-400 hover:text-rose-200 hover:bg-rose-950/60 border-rose-800/40 cursor-pointer"
                                title="Pindahkan ke Keranjang Sampah (Hanya Pemilik)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                disabled
                                className="p-1.5 rounded-lg border text-slate-500 bg-slate-800/60 border-slate-700 cursor-not-allowed opacity-60 flex items-center gap-0.5"
                                title="Hanya Pemilik Database yang dapat menghapus database. Administrator tidak diizinkan menghapus database."
                              >
                                <Lock className="w-3 h-3 text-slate-500" />
                                <Trash2 className="w-3.5 h-3.5 text-slate-500" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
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

      {/* Soft Delete (Move to Trash) Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2 bg-rose-500/10 rounded-xl">
                <Archive className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Pindahkan ke Keranjang Sampah</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Apakah Anda yakin ingin memindahkan database <span className="font-bold text-white">{deleteTarget.name}</span> ({deleteTarget.companyName || 'Tanpa Perusahaan'}) ke Keranjang Sampah?
            </p>

            <div className="p-3 bg-amber-950/60 border border-amber-800/80 rounded-xl text-amber-200 text-xs flex items-start gap-2">
              <Clock className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <span>
                Database ini akan tersimpan di Keranjang Sampah selama <strong>1 bulan (30 hari)</strong> dan dapat dipulihkan kembali sewaktu-waktu.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-700">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer"
              >
                Pindahkan ke Sampah
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Confirmation Modal */}
      {permDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-red-600 rounded-2xl max-w-md w-full p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-red-500">
              <div className="p-2 bg-red-500/10 rounded-xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Hapus Permanen Database</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Apakah Anda yakin ingin <strong>MENGHAPUS PERMANEN</strong> database <span className="font-bold text-white">{permDeleteTarget.name}</span> ({permDeleteTarget.companyName || 'Tanpa Perusahaan'})?
            </p>

            <div className="p-3 bg-red-950/80 border border-red-800/80 rounded-xl text-red-200 text-xs flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span>
                <strong>Tindakan Permanen!</strong> Seluruh transaksi, bagan akun (COA), dan riwayat jurnal pada database ini akan dimusnahkan secara permanen dari server dan browser.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setPermDeleteTarget(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handlePermanentDeleteConfirm}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Access Management Modal (Owner, Administrator, Penglihat) */}
      {managingAdminsDb && (() => {
        const currentUserEmail = getCurrentUserEmail();
        const isDev = isDevMode || isDeveloperOrEditor(currentUserEmail);
        const canManage = canUserManageAdmins(managingAdminsDb, currentUserEmail);
        const myViewerRole = getViewerRoleForUser(managingAdminsDb, currentUserEmail);
        const isViewer = isUserDatabaseViewer(managingAdminsDb, currentUserEmail);

        return (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-indigo-500/50 rounded-2xl max-w-xl w-full p-6 text-white space-y-5 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <span>{canManage ? 'Kelola Akses Kolaborasi Database' : 'Daftar Tim & Hak Akses Database'}</span>
                      {!canManage && (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Hanya Lihat</span>
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-indigo-300 font-semibold mt-0.5">
                      {managingAdminsDb.name} {managingAdminsDb.companyName ? `(${managingAdminsDb.companyName})` : ''}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setManagingAdminsDb(null)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-5 pr-1 flex-1">
                {/* Notice for Locked Viewer Mode */}
                {!canManage && (
                  <div className="bg-amber-950/70 border border-amber-500/50 rounded-xl p-3 text-amber-200 text-xs flex items-start gap-2.5 shadow-md animate-in fade-in">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-bold text-amber-300 flex items-center gap-2">
                        <span>Akses Penglihat Terkunci</span>
                        <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded text-[10px] font-mono border border-amber-500/40">
                          Peran: {myViewerRole}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Akun Anda berstatus <strong>Penglihat ({myViewerRole})</strong> pada database ini. Akun Penglihat dikunci dan tidak memiliki wewenang untuk menambah atau mengundang akun baru, mengubah jabatan peran, maupun mencabut hak akses anggota. Tindakan ini hanya dapat dilakukan oleh <strong>Pemilik</strong> dan <strong>Administrator</strong>.
                      </p>
                    </div>
                  </div>
                )}

                {/* Info Box: 3 Roles Explanations */}
                <div className="bg-slate-800/80 border border-indigo-500/30 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-indigo-400" />
                    <span>3 Tingkatan Hak Akses Database:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    {/* Role 1: Pemilik */}
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30 flex flex-col justify-between">
                      <div>
                        <div className="font-bold text-amber-300 flex items-center gap-1">
                          <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>1. Pemilik</span>
                        </div>
                        <p className="text-slate-300 mt-1 leading-snug text-[10px]">
                          Akses mutlak: kelola transaksi, COA, laporan, tambah/kelola admin &amp; penglihat, &amp; <strong>bisa hapus database</strong>.
                        </p>
                      </div>
                    </div>

                    {/* Role 2: Administrator */}
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-blue-500/30 flex flex-col justify-between">
                      <div>
                        <div className="font-bold text-blue-300 flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          <span>2. Administrator</span>
                        </div>
                        <p className="text-slate-300 mt-1 leading-snug text-[10px]">
                          Akses penuh: input transaksi, kelola admin/penglihat, COA, laporan, kelola komentar. <em>Tidak bisa hapus database</em>.
                        </p>
                      </div>
                    </div>

                    {/* Role 3: Penglihat */}
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-emerald-500/30 flex flex-col justify-between">
                      <div>
                        <div className="font-bold text-emerald-300 flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>3. Penglihat (Viewer)</span>
                        </div>
                        <p className="text-slate-300 mt-1 leading-snug text-[10px]">
                          <strong>Read-Only + Komentar</strong>: Lihat laporan &amp; beri komentar. <em>Terkunci dari menambah pengguna lain atau edit transaksi</em>.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1. Owner Section */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    👑 1. Pemilik Utama Database (Owner)
                  </label>
                  <div className="flex items-center justify-between bg-slate-800/90 border border-amber-500/40 rounded-xl p-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 bg-amber-500/20 rounded-lg text-amber-400">
                        <Crown className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">
                          {managingAdminsDb.ownerId === 'developer' || managingAdminsDb.id === 'db-default'
                            ? 'Pengembang System'
                            : managingAdminsDb.ownerName || managingAdminsDb.ownerId || 'Pemilik'}
                        </div>
                        <div className="text-[11px] text-amber-300 font-mono">
                          {managingAdminsDb.ownerId || 'developer'}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-md">
                      PEMILIK UTAMA
                    </span>
                  </div>
                </div>

                {/* 2. Administrators List Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      🛡️ 2. Daftar Administrator ({(managingAdminsDb.adminEmails || []).length})
                    </label>
                  </div>

                  {!(managingAdminsDb.adminEmails && managingAdminsDb.adminEmails.length > 0) ? (
                    <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-3 text-center text-xs text-slate-400">
                      Belum ada Administrator tambahan.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {managingAdminsDb.adminEmails.map((email) => (
                        <div
                          key={email}
                          className="flex items-center justify-between bg-slate-800/90 border border-blue-500/30 rounded-xl p-2.5 hover:border-blue-500/60 transition-all"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="p-1.5 bg-blue-500/20 rounded-lg text-blue-400 shrink-0">
                              <Shield className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-semibold text-white block truncate">
                                {email}
                              </span>
                              <span className="text-[10px] text-blue-300 block">
                                Hak Akses: Administrator (Input data, kelola akses &amp; komentar)
                              </span>
                            </div>
                          </div>

                          {canManage && (
                            <button
                              type="button"
                              onClick={() => handleRemoveAdmin(email)}
                              className="px-2 py-1 text-xs text-rose-400 hover:text-white hover:bg-rose-600 rounded-lg transition-colors border border-rose-500/30 flex items-center gap-1 cursor-pointer shrink-0 ml-2"
                              title="Cabut Akses Administrator"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Viewers List Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      👁️ 3. Daftar Penglihat / Viewer ({(managingAdminsDb.viewerEmails || []).length})
                    </label>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setIsImportViewersOpen(true)}
                        className="px-2.5 py-1 text-xs font-bold bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded-lg transition-all border border-emerald-500/40 flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                        title="Import Akun Google dan Peran Penglihat dari file Excel (.xlsx / .csv)"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Import Excel</span>
                      </button>
                    )}
                  </div>

                  {!(managingAdminsDb.viewerEmails && managingAdminsDb.viewerEmails.length > 0) ? (
                    <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-3 text-center text-xs text-slate-400">
                      Belum ada akun Penglihat terdaftar.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {managingAdminsDb.viewerEmails.map((email) => {
                        const viewerRole = getViewerRoleForUser(managingAdminsDb, email);
                        const isEditingThis = editingViewerEmail === email;

                        return (
                          <div
                            key={email}
                            className="bg-slate-800/90 border border-emerald-500/30 rounded-xl p-2.5 hover:border-emerald-500/60 transition-all space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="p-1.5 bg-emerald-500/20 rounded-lg text-emerald-400 shrink-0">
                                  <Eye className="w-3.5 h-3.5" />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold text-white block truncate">
                                    {email}
                                  </span>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[10px] text-slate-400">Peran:</span>
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800">
                                      {viewerRole}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {canManage && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => isEditingThis ? setEditingViewerEmail(null) : handleStartEditViewerRole(email)}
                                    className={`px-2 py-1 text-xs rounded-lg transition-colors border flex items-center gap-1 cursor-pointer ${
                                      isEditingThis
                                        ? 'text-slate-300 bg-slate-700 border-slate-600'
                                        : 'text-emerald-400 hover:text-white hover:bg-emerald-700/60 border-emerald-500/30'
                                    }`}
                                    title="Ubah Peran / Jabatan Penglihat"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                    <span>{isEditingThis ? 'Batal' : 'Ubah Peran'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleRemoveViewer(email)}
                                    className="px-2 py-1 text-xs text-rose-400 hover:text-white hover:bg-rose-600 rounded-lg transition-colors border border-rose-500/30 flex items-center gap-1 cursor-pointer"
                                    title="Cabut Akses Penglihat"
                                  >
                                    <UserMinus className="w-3.5 h-3.5" />
                                    <span>Hapus</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Inline Edit Role Form (Only for Admins/Owner) */}
                            {canManage && isEditingThis && (
                              <div className="pt-2 border-t border-slate-700/80 flex flex-wrap items-center gap-2 animate-in fade-in">
                                <select
                                  value={editingRoleValue}
                                  onChange={(e) => setEditingRoleValue(e.target.value)}
                                  className="bg-slate-900 border border-slate-600 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-emerald-500"
                                >
                                  <option value="Dewan Pengawas">Dewan Pengawas / Pembina</option>
                                  <option value="Auditor Independen">Auditor Independen</option>
                                  <option value="Pengurus Organisasi">Pengurus Organisasi</option>
                                  <option value="Mitra">Mitra Kerjasama / Donatur</option>
                                  <option value="Anggota">Anggota Organisasi / Koperasi</option>
                                  <option value="Manajer Keuangan">Manajer Keuangan</option>
                                  <option value="Staff Akuntansi">Staff Akuntansi</option>
                                  <option value="Komisaris">Komisaris</option>
                                  <option value="Direktur">Direktur</option>
                                  <option value="Staff Reviewer">Staff Reviewer</option>
                                  <option value="KUSTOM">Kustom (Ketik Sendiri)...</option>
                                </select>

                                {editingRoleValue === 'KUSTOM' && (
                                  <input
                                    type="text"
                                    value={editingCustomRole}
                                    onChange={(e) => setEditingCustomRole(e.target.value)}
                                    placeholder="Ketik peran kustom..."
                                    className="bg-slate-900 border border-slate-600 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                  />
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleSaveViewerRole(email)}
                                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-sm"
                                >
                                  Simpan Peran
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Add New User Access Form (Only for Owner and Administrator) */}
                {canManage ? (
                  <form onSubmit={handleAddMemberSubmit} className="space-y-3 pt-3 border-t border-slate-800">
                    <label className="block text-xs font-bold text-slate-300">
                      + Beri Akses Pengguna Baru (Email Google)
                    </label>

                    {/* Role Selector Pill */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedShareRole('VIEWER')}
                        className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition-colors cursor-pointer ${
                          selectedShareRole === 'VIEWER'
                            ? 'bg-emerald-950/70 border-emerald-500 text-white shadow-sm ring-1 ring-emerald-500/40'
                            : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <Eye className={`w-4 h-4 mt-0.5 shrink-0 ${selectedShareRole === 'VIEWER' ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <div>
                          <div className="text-xs font-bold">3. Penglihat (Viewer)</div>
                          <div className="text-[10px] text-slate-300 mt-0.5">
                            Hanya lihat &amp; beri komentar review
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedShareRole('ADMIN')}
                        className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition-colors cursor-pointer ${
                          selectedShareRole === 'ADMIN'
                            ? 'bg-blue-950/70 border-blue-500 text-white shadow-sm ring-1 ring-blue-500/40'
                            : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <Shield className={`w-4 h-4 mt-0.5 shrink-0 ${selectedShareRole === 'ADMIN' ? 'text-blue-400' : 'text-slate-500'}`} />
                        <div>
                          <div className="text-xs font-bold">2. Administrator</div>
                          <div className="text-[10px] text-slate-300 mt-0.5">
                            Akses penuh input transaksi &amp; COA
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* If Viewer is selected, define initial role */}
                    {selectedShareRole === 'VIEWER' && (
                      <div className="p-3 bg-slate-800/60 border border-emerald-500/30 rounded-xl space-y-2 animate-in fade-in">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-semibold text-emerald-300">
                            Kedudukan Penglihat :
                          </label>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => setIsImportViewersOpen(true)}
                              className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                              title="Import Massal dari file Excel (.xlsx / .csv)"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                              <span>Import Massal dari Excel...</span>
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={selectedViewerRole}
                            onChange={(e) => setSelectedViewerRole(e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 flex-1 min-w-[200px]"
                          >
                            <option value="Dewan Pengawas">Dewan Pengawas / Pembina</option>
                            <option value="Auditor Independen">Auditor Independen</option>
                            <option value="Pengurus Organisasi">Pengurus Organisasi</option>
                            <option value="Mitra">Mitra Kerjasama / Donatur</option>
                            <option value="Anggota">Anggota Organisasi / Koperasi</option>
                            <option value="Manajer Keuangan">Manajer Keuangan</option>
                            <option value="Staff Akuntansi">Staff Akuntansi</option>
                            <option value="Komisaris">Komisaris Perusahaan</option>
                            <option value="Direktur">Direktur / Pimpinan</option>
                            <option value="Staff Reviewer">Staff Reviewer / Pengamat</option>
                            <option value="KUSTOM">Kustom (Ketik Sendiri)...</option>
                          </select>

                          {selectedViewerRole === 'KUSTOM' && (
                            <input
                              type="text"
                              required
                              value={customViewerRole}
                              onChange={(e) => setCustomViewerRole(e.target.value)}
                              placeholder="Masukkan nama peran kustom..."
                              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 flex-1 min-w-[180px]"
                            />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400">
                          ℹ️ Saat pengguna ini menambahkan komentar pada transaksi/laporan, perannya akan otomatis tercatat sesuai jabatan ini.
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Masukkan email Google (misal: pengawas@gmail.com)"
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                        autoComplete="off"
                      />
                      <button
                        type="submit"
                        className={`px-4 py-2 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 ${
                          selectedShareRole === 'ADMIN'
                            ? 'bg-blue-600 hover:bg-blue-500'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>
                          {selectedShareRole === 'ADMIN' ? 'Tambah Admin' : 'Tambah Penglihat'}
                        </span>
                      </button>
                    </div>

                    {/* Feedback messages */}
                    {adminError && (
                      <div className="p-2.5 bg-rose-950/80 border border-rose-800/80 rounded-xl text-rose-200 text-xs flex items-center gap-2 animate-in fade-in">
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{adminError}</span>
                      </div>
                    )}

                    {adminSuccess && (
                      <div className="p-2.5 bg-emerald-950/80 border border-emerald-800/80 rounded-xl text-emerald-200 text-xs flex items-center gap-2 animate-in fade-in">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{adminSuccess}</span>
                      </div>
                    )}
                  </form>
                ) : (
                  <div className="p-4 bg-slate-950/70 border border-slate-800/90 rounded-xl text-center space-y-2 pt-4">
                    <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700/80 flex items-center justify-center mx-auto text-amber-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-300">Penambahan Pengguna Terkunci</h4>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto leading-relaxed mt-1">
                        Akun Penglihat tidak dapat menambahkan pengguna baru atau mengubah tim. Hubungi Pemilik atau Administrator jika diperlukan penambahan anggota.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end pt-3 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setManagingAdminsDb(null)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Member Removal In-App Confirmation Modal */}
      {confirmRemoveMember && (
        <div className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-500/20 text-rose-400 rounded-xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Cabut Hak Akses Pengguna</h3>
                <p className="text-xs text-slate-400">Konfirmasi pencabutan hak akses database</p>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Email Pengguna:</span>
                <span className="font-mono font-semibold text-white truncate max-w-[240px]">
                  {confirmRemoveMember.email}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Status Peran:</span>
                <span className="font-semibold text-rose-300">
                  {confirmRemoveMember.role === 'ADMIN'
                    ? 'Administrator'
                    : `Penglihat (${confirmRemoveMember.roleTitle || 'Viewer'})`}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Apakah Anda yakin ingin mencabut hak akses akun ini? Pengguna tidak akan lagi dapat melihat maupun mengakses database ini.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmRemoveMember(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeRemoveMember}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition-colors shadow-lg shadow-rose-900/30 flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <UserMinus className="w-4 h-4" />
                <span>Ya, Cabut Akses</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Viewers Excel Modal */}
      {isImportViewersOpen && managingAdminsDb && (
        <ImportViewersModal
          isOpen={isImportViewersOpen}
          onClose={() => setIsImportViewersOpen(false)}
          database={managingAdminsDb}
          onSuccess={(updatedDb, msg) => {
            setManagingAdminsDb(updatedDb);
            refreshData();
            setAdminSuccess(msg);
            setTimeout(() => setAdminSuccess(''), 4500);
          }}
        />
      )}
    </div>
  );
};
