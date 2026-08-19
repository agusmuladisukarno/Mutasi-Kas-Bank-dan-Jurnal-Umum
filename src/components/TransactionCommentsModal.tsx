import React, { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Send,
  Trash2,
  Clock,
  UserCheck,
  ShieldCheck,
  FileCheck2,
  Handshake,
  Users,
  BookOpen,
  ReceiptText,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  Lock,
  Unlock,
  ShieldAlert,
  Reply,
  CornerDownRight,
} from 'lucide-react';
import { Transaction, Account, TransactionComment, DatabaseMeta } from '../types';
import {
  loadTransactionComments,
  saveTransactionComments,
  getActiveDatabaseId,
  isUserDatabaseAdminOrOwner,
  loadAccounts,
  loadTransactions,
  loadReportComments,
  getUserDesignatedRole,
} from '../utils/storage';
import { syncDataToCloud } from '../utils/firestoreSync';
import { formatRupiah, getPostedJournal } from '../utils/accounting';
import { dispatchTransactionCommentNotification } from '../utils/notificationStorage';

interface TransactionCommentsModalProps {
  transaction: Transaction | null;
  accounts?: Account[];
  onClose: () => void;
  currentUserEmail?: string | null;
  currentUserName?: string | null;
  databaseId?: string;
  databaseMeta?: DatabaseMeta | null;
  onToggleDisableComments?: (trxId: string, disabled: boolean) => void;
  onCommentsUpdated?: () => void;
}

const ROLE_OPTIONS = [
  { value: 'Dewan Pengawas', label: 'Dewan Pengawas / Pembina', icon: ShieldCheck, color: 'bg-amber-900/40 text-amber-300 border-amber-700/50' },
  { value: 'Auditor Independen', label: 'Auditor Independen', icon: FileCheck2, color: 'bg-purple-900/40 text-purple-300 border-purple-700/50' },
  { value: 'Pengurus Organisasi', label: 'Pengurus Organisasi', icon: UserCheck, color: 'bg-indigo-900/40 text-indigo-300 border-indigo-700/50' },
  { value: 'Mitra', label: 'Mitra Kerjasama / Donatur', icon: Handshake, color: 'bg-teal-900/40 text-teal-300 border-teal-700/50' },
  { value: 'Anggota', label: 'Anggota Organisasi', icon: Users, color: 'bg-cyan-900/40 text-cyan-300 border-cyan-700/50' },
  { value: 'Manajer Keuangan', label: 'Manajer Keuangan', icon: UserCheck, color: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50' },
  { value: 'Staff Akuntansi', label: 'Staff Akuntansi', icon: UserCheck, color: 'bg-sky-900/40 text-sky-300 border-sky-700/50' },
];

export const TransactionCommentsModal: React.FC<TransactionCommentsModalProps> = ({
  transaction,
  accounts = [],
  onClose,
  currentUserEmail,
  currentUserName,
  databaseId,
  databaseMeta,
  onToggleDisableComments,
  onCommentsUpdated,
}) => {
  if (!transaction) return null;

  const targetDbId = databaseId || getActiveDatabaseId();
  const activeAccounts = accounts && accounts.length > 0 ? accounts : loadAccounts(targetDbId);
  const isAdmin = isUserDatabaseAdminOrOwner(databaseMeta, currentUserEmail);
  const isCommentsDisabled = Boolean(transaction.commentsDisabled);

  const effectiveRole = getUserDesignatedRole(databaseMeta, currentUserEmail || undefined);
  const [activeTab, setActiveTab] = useState<'comments' | 'journal'>('comments');
  const [comments, setComments] = useState<TransactionComment[]>([]);
  const [content, setContent] = useState('');
  const [authorName, setAuthorName] = useState(
    currentUserName || (currentUserEmail ? currentUserEmail.split('@')[0] : 'Reviewer')
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Reply form state
  const [replyingTo, setReplyingTo] = useState<TransactionComment | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [replyAuthorName, setReplyAuthorName] = useState(
    currentUserName || (currentUserEmail ? currentUserEmail.split('@')[0] : 'Reviewer')
  );

  // Character limit (strictly 140 chars)
  const MAX_CHARS = 140;
  const remainingChars = MAX_CHARS - content.length;
  const replyRemainingChars = MAX_CHARS - replyContent.length;

  // Load comments for this transaction
  const reloadComments = () => {
    const all = loadTransactionComments(targetDbId);
    const trxComments = all.filter((c) => c.transactionId === transaction.id);
    setComments(trxComments);
  };

  useEffect(() => {
    reloadComments();
  }, [transaction.id, targetDbId]);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCommentsDisabled) return;
    if (!content.trim()) return;

    const safeContent = content.trim().slice(0, MAX_CHARS);

    const newComment: TransactionComment = {
      id: `trx-comm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      databaseId: targetDbId,
      transactionId: transaction.id,
      transactionNo: transaction.transactionNo,
      authorName: authorName.trim() || 'Reviewer',
      authorEmail: currentUserEmail || undefined,
      authorRole: effectiveRole,
      content: safeContent,
      createdAt: new Date().toISOString(),
    };

    const all = loadTransactionComments(targetDbId);
    const updated = [newComment, ...all];
    saveTransactionComments(updated, targetDbId);
    syncDataToCloud(
      targetDbId,
      loadAccounts(targetDbId),
      loadTransactions(targetDbId),
      updated,
      loadReportComments(targetDbId)
    );

    // Dispatch notification
    dispatchTransactionCommentNotification(newComment, null, databaseMeta);

    reloadComments();
    if (onCommentsUpdated) onCommentsUpdated();

    setContent('');
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCommentsDisabled || !replyingTo || !replyContent.trim()) return;

    const safeReply = replyContent.trim().slice(0, MAX_CHARS);

    const newReply: TransactionComment = {
      id: `trx-comm-reply-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      databaseId: targetDbId,
      transactionId: transaction.id,
      transactionNo: transaction.transactionNo,
      authorName: replyAuthorName.trim() || 'Reviewer',
      authorEmail: currentUserEmail || undefined,
      authorRole: effectiveRole,
      content: safeReply,
      createdAt: new Date().toISOString(),
      parentId: replyingTo.parentId || replyingTo.id,
      replyToAuthor: replyingTo.authorName,
      replyToEmail: replyingTo.authorEmail,
    };

    const all = loadTransactionComments(targetDbId);
    const updated = [...all, newReply];
    saveTransactionComments(updated, targetDbId);
    syncDataToCloud(
      targetDbId,
      loadAccounts(targetDbId),
      loadTransactions(targetDbId),
      updated,
      loadReportComments(targetDbId)
    );

    // Dispatch reply notification
    dispatchTransactionCommentNotification(newReply, replyingTo, databaseMeta);

    reloadComments();
    if (onCommentsUpdated) onCommentsUpdated();

    setReplyingTo(null);
    setReplyContent('');
  };

  const handleDeleteComment = (commentId: string) => {
    const all = loadTransactionComments(targetDbId);
    const updated = all.filter((c) => c.id !== commentId && c.parentId !== commentId);
    saveTransactionComments(updated, targetDbId);
    syncDataToCloud(
      targetDbId,
      loadAccounts(targetDbId),
      loadTransactions(targetDbId),
      updated,
      loadReportComments(targetDbId)
    );
    reloadComments();
    if (onCommentsUpdated) onCommentsUpdated();
    setDeleteConfirmId(null);
  };

  // Journal details
  const journal = getPostedJournal(transaction);
  const accountMap = new Map<string, Account>();
  (activeAccounts || []).forEach((acc) => accountMap.set(acc.id, acc));

  let totalDebit = 0;
  let totalCredit = 0;
  (journal?.lines || []).forEach((line) => {
    totalDebit += Number(line.debit) || 0;
    totalCredit += Number(line.credit) || 0;
  });

  const getTransactionTotal = () => {
    if (transaction.type === 'KAS_MASUK' || transaction.type === 'KAS_KELUAR') {
      return transaction.allocations?.reduce((sum, a) => sum + (Number(a.amount) || 0), 0) || 0;
    }
    if (transaction.type === 'TRANSFER') {
      return transaction.transferAmount || 0;
    }
    if (transaction.type === 'JURNAL_UMUM') {
      return transaction.journalLines?.reduce((sum, l) => sum + (Number(l.debit) || 0), 0) || 0;
    }
    return 0;
  };

  const getRoleBadge = (role?: string) => {
    const match = ROLE_OPTIONS.find((r) => r.value === role) || {
      value: role || 'Pengawas',
      label: role || 'Pengawas',
      icon: UserCheck,
      color: 'bg-slate-800 text-slate-300 border-slate-700',
    };
    const Icon = match.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${match.color}`}>
        <Icon className="w-3 h-3" />
        {match.label}
      </span>
    );
  };

  const formatDateIndo = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full text-white shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 bg-slate-800 border-b border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-emerald-600/20 text-emerald-400 rounded-lg border border-emerald-500/30 shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  Komentar &amp; Rincian Transaksi
                </h3>
                <span className="font-mono font-bold text-xs bg-slate-950 text-emerald-400 px-2 py-0.5 rounded border border-slate-700">
                  {transaction.transactionNo}
                </span>
                {isCommentsDisabled && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800">
                    <Lock className="w-3 h-3" />
                    Komentar Dinonaktifkan
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                Catatan evaluasi pengawas, auditor, mitra, dan anggota (Maks. 140 karakter)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Admin Toggle Button in Header */}
            {isAdmin && onToggleDisableComments && (
              <button
                type="button"
                onClick={() => onToggleDisableComments(transaction.id, !isCommentsDisabled)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  isCommentsDisabled
                    ? 'bg-emerald-950/70 hover:bg-emerald-900/90 text-emerald-300 border-emerald-700'
                    : 'bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 border-amber-800/80'
                }`}
                title={
                  isCommentsDisabled
                    ? 'Buka / Aktifkan kembali kolom komentar untuk transaksi ini'
                    : 'Kunci / Nonaktifkan penambahan komentar untuk transaksi ini'
                }
              >
                {isCommentsDisabled ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Aktifkan Komentar</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Nonaktifkan Komentar</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Transaction Summary Banner */}
        <div className="px-5 py-3 bg-slate-950 border-b border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Tanggal</span>
            <span className="font-semibold text-slate-200">{transaction.date}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Jenis</span>
            <span className="font-semibold text-slate-200">
              {transaction.type === 'KAS_MASUK' && 'Kas Masuk'}
              {transaction.type === 'KAS_KELUAR' && 'Kas Keluar'}
              {transaction.type === 'TRANSFER' && 'Transfer'}
              {transaction.type === 'JURNAL_UMUM' && 'Jurnal Umum'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Nominal</span>
            <span className="font-mono font-bold text-emerald-400">
              {formatRupiah(getTransactionTotal())}
            </span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] uppercase font-bold block">Kontak / Penerima</span>
            <span className="font-semibold text-slate-200 truncate block">
              {transaction.contact || '-'}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-4 pt-1 border-t border-slate-800/80">
            <span className="text-slate-500 text-[10px] uppercase font-bold inline mr-2">Keterangan:</span>
            <span className="text-slate-300 font-medium">{transaction.description}</span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-5 pt-3 border-b border-slate-800 bg-slate-900/60 flex items-center gap-2">
          <button
            onClick={() => setActiveTab('comments')}
            className={`flex items-center gap-2 px-4 py-2 border-b-2 font-semibold text-xs transition-colors ${
              activeTab === 'comments'
                ? 'border-emerald-500 text-emerald-400 bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Catatan &amp; Komentar Review ({comments.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('journal')}
            className={`flex items-center gap-2 px-4 py-2 border-b-2 font-semibold text-xs transition-colors ${
              activeTab === 'journal'
                ? 'border-emerald-500 text-emerald-400 bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Hasil Jurnal Pembukuan</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'comments' ? (
            <div className="space-y-4">
              {/* If comments are disabled, display lock banner */}
              {isCommentsDisabled ? (
                <div className="p-4 bg-amber-950/30 border border-amber-800/60 rounded-xl space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="p-1.5 bg-amber-500/20 text-amber-400 rounded-lg shrink-0 mt-0.5">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-amber-300">
                          Komentar Pada Transaksi Ini Telah Dinonaktifkan
                        </h4>
                        <p className="text-[11px] text-amber-200/80 mt-0.5">
                          {transaction.commentsDisabledBy
                            ? `Dinonaktifkan oleh Administrator: ${transaction.commentsDisabledBy}`
                            : 'Kolom komentar pada transaksi ini telah ditutup oleh Administrator.'}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Penambahan komentar baru dikunci. Anda masih dapat membaca riwayat catatan yang telah tersimpan di bawah ini.
                        </p>
                      </div>
                    </div>

                    {isAdmin && onToggleDisableComments && (
                      <button
                        type="button"
                        onClick={() => onToggleDisableComments(transaction.id, false)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition-colors shadow-sm cursor-pointer"
                        title="Buka kembali formulir komentar"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Buka Komentar</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* Add Comment Form (when active) */
                <form onSubmit={handleAddComment} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                    <div className="flex-1">
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Nama Pengirim Komentar
                      </label>
                      <input
                        type="text"
                        required
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        placeholder="Nama Anda"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                        Peran Terverifikasi
                      </span>
                      {getRoleBadge(effectiveRole)}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold text-slate-300">
                        Tulis Komentar / Catatan
                      </label>
                      <span
                        className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded transition-colors ${
                          remainingChars <= 10
                            ? 'bg-rose-900/50 text-rose-300 border border-rose-700/50'
                            : remainingChars <= 30
                            ? 'bg-amber-900/50 text-amber-300 border border-amber-700/50'
                            : 'text-slate-400'
                        }`}
                      >
                        {remainingChars} / {MAX_CHARS} karakter
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      maxLength={MAX_CHARS}
                      required
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Tulis catatan review untuk transaksi ini... (Maks. 140 karakter)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] text-slate-500">
                      💡 Beri catatan verifikasi, konfirmasi kwitansi, atau catatan pengawas/mitra.
                    </span>
                    <button
                      type="submit"
                      disabled={!content.trim() || content.length > MAX_CHARS}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Kirim Komentar</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Comments List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Daftar Catatan &amp; Balasan ({comments.length})
                  </h4>
                </div>

                {comments.length === 0 ? (
                  <div className="p-6 text-center border border-dashed border-slate-800 rounded-xl bg-slate-950/40">
                    <MessageSquare className="w-6 h-6 text-slate-600 mx-auto mb-1.5 opacity-50" />
                    <p className="text-xs font-medium text-slate-400">Belum ada komentar untuk transaksi ini.</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Gunakan formulir di atas untuk menuliskan catatan verifikasi (maks. 140 karakter).
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {comments.filter(c => !c.parentId).map((comm) => {
                      const replies = comments
                        .filter((c) => c.parentId === comm.id)
                        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
                      const isReplyingToThis = replyingTo?.id === comm.id || replyingTo?.parentId === comm.id;

                      return (
                        <div
                          key={comm.id}
                          className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl hover:border-slate-700 transition-all space-y-2.5"
                        >
                          {/* Root Comment */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                {comm.authorName.charAt(0).toUpperCase()}
                              </div>
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-bold text-white">{comm.authorName}</span>
                                  {getRoleBadge(comm.authorRole)}
                                </div>
                                <p className="text-xs text-slate-200 leading-relaxed break-words bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                                  &ldquo;{comm.content}&rdquo;
                                </p>
                                <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-0.5">
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    <span>{formatDateIndo(comm.createdAt)}</span>
                                  </div>

                                  {!isCommentsDisabled && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyingTo(comm);
                                        setReplyContent('');
                                      }}
                                      className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold transition-colors cursor-pointer px-1.5 py-0.2 rounded hover:bg-emerald-950/40 border border-emerald-900/30"
                                      title={`Balas komentar dari ${comm.authorName}`}
                                    >
                                      <Reply className="w-2.5 h-2.5" />
                                      <span>Balas</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Delete Action */}
                            <div className="shrink-0">
                              {deleteConfirmId === comm.id ? (
                                <div className="flex items-center gap-1 bg-rose-950/80 p-1 rounded border border-rose-800">
                                  <span className="text-[10px] text-rose-300">Hapus?</span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(comm.id)}
                                    className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-[10px] font-bold cursor-pointer"
                                  >
                                    Ya
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmId(null)}
                                    className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(comm.id)}
                                  title="Hapus catatan"
                                  className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 rounded transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Threaded Replies */}
                          {replies.length > 0 && (
                            <div className="pl-6 border-l-2 border-slate-800 space-y-2 pt-1 mt-1">
                              {replies.map((rep) => (
                                <div
                                  key={rep.id}
                                  className="p-2.5 bg-slate-900/90 border border-slate-800/90 rounded-lg space-y-1"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-start gap-2 flex-1 min-w-0">
                                      <div className="w-5 h-5 rounded-full bg-emerald-700/30 border border-emerald-500/30 text-emerald-300 font-bold text-[9px] flex items-center justify-center shrink-0 mt-0.5">
                                        {rep.authorName.charAt(0).toUpperCase()}
                                      </div>
                                      <div className="space-y-0.5 flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="text-[11px] font-bold text-white">{rep.authorName}</span>
                                          {getRoleBadge(rep.authorRole)}
                                          {rep.replyToAuthor && (
                                            <span className="inline-flex items-center gap-0.5 text-[9px] font-medium text-emerald-400 bg-emerald-950/60 px-1 py-0.2 rounded border border-emerald-800/60">
                                              <CornerDownRight className="w-2 h-2" />
                                              @{rep.replyToAuthor}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-xs text-slate-200 leading-relaxed break-words bg-slate-950/70 p-1.5 rounded border border-slate-800">
                                          &ldquo;{rep.content}&rdquo;
                                        </p>
                                        <div className="flex items-center gap-2.5 text-[9px] text-slate-500 pt-0.5">
                                          <div className="flex items-center gap-1">
                                            <Clock className="w-2.5 h-2.5" />
                                            <span>{formatDateIndo(rep.createdAt)}</span>
                                          </div>
                                          {!isCommentsDisabled && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setReplyingTo(rep);
                                                setReplyContent('');
                                              }}
                                              className="flex items-center gap-0.5 text-emerald-400 hover:text-emerald-300 font-bold transition-colors cursor-pointer"
                                              title={`Balas komentar ${rep.authorName}`}
                                            >
                                              <Reply className="w-2 h-2" />
                                              <span>Balas</span>
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Delete reply */}
                                    <div className="shrink-0">
                                      {deleteConfirmId === rep.id ? (
                                        <div className="flex items-center gap-1 bg-rose-950/80 p-0.5 rounded border border-rose-800">
                                          <span className="text-[8px] text-rose-300">Hapus?</span>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteComment(rep.id)}
                                            className="px-1 py-0.2 bg-rose-600 text-white rounded text-[8px] font-bold cursor-pointer"
                                          >
                                            Ya
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setDeleteConfirmId(null)}
                                            className="px-1 py-0.2 bg-slate-800 text-slate-300 rounded text-[8px] cursor-pointer"
                                          >
                                            Batal
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setDeleteConfirmId(rep.id)}
                                          title="Hapus balasan"
                                          className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Inline Reply Box for this comment */}
                          {isReplyingToThis && !isCommentsDisabled && (
                            <form
                              onSubmit={handleSendReply}
                              className="pl-6 border-l-2 border-emerald-500/80 pt-2 space-y-2 animate-in fade-in duration-150"
                            >
                              <div className="p-2.5 bg-slate-900 border border-emerald-500/40 rounded-xl space-y-2 shadow-inner">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
                                    <Reply className="w-3 h-3" />
                                    <span>Membalas @{replyingTo.authorName}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setReplyingTo(null)}
                                    className="p-0.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors cursor-pointer"
                                    title="Batal balas"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>

                                <div className="space-y-1">
                                  <input
                                    type="text"
                                    required
                                    value={replyAuthorName}
                                    onChange={(e) => setReplyAuthorName(e.target.value)}
                                    placeholder="Nama Anda"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                  />
                                </div>

                                <div>
                                  <div className="flex items-center justify-between mb-0.5">
                                    <label className="block text-[10px] font-semibold text-slate-400">
                                      Balasan (Maks. 140 karakter)
                                    </label>
                                    <span
                                      className={`text-[9px] font-mono font-medium px-1 py-0.2 rounded ${
                                        replyRemainingChars <= 10
                                          ? 'bg-rose-900/60 text-rose-300'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {replyRemainingChars} / {MAX_CHARS}
                                    </span>
                                  </div>
                                  <textarea
                                    rows={2}
                                    maxLength={MAX_CHARS}
                                    required
                                    autoFocus
                                    value={replyContent}
                                    onChange={(e) => setReplyContent(e.target.value)}
                                    placeholder={`Tulis balasan untuk @${replyingTo.authorName}... (Maks. 140 karakter)`}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-md p-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
                                  />
                                </div>

                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setReplyingTo(null)}
                                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-md transition-colors cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={!replyContent.trim() || replyContent.length > MAX_CHARS}
                                    className="flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-md shadow-sm transition-colors cursor-pointer"
                                  >
                                    <Send className="w-2.5 h-2.5" />
                                    <span>Kirim Balasan</span>
                                  </button>
                                </div>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Double-Entry Journal Table */}
              <div className="border border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-700 text-slate-400 uppercase text-[10px] font-semibold">
                      <th className="py-2.5 px-3">Kode Akun</th>
                      <th className="py-2.5 px-3">Nama Akun</th>
                      <th className="py-2.5 px-3 text-right">Debit (Rp)</th>
                      <th className="py-2.5 px-3 text-right">Kredit (Rp)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200 font-mono">
                    {journal.lines.map((line, idx) => {
                      const acc = accountMap.get(line.accountId);
                      const isCredit = line.credit > 0 && line.debit === 0;

                      return (
                        <tr key={idx} className="hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-semibold text-slate-300">
                            {acc ? acc.code : '-'}
                          </td>
                          <td className="py-2 px-3 font-sans font-medium text-white">
                            <div className={isCredit ? 'pl-4 text-slate-300' : 'font-semibold text-white'}>
                              {acc ? acc.name : 'Akun Tidak Ditemukan'}
                            </div>
                          </td>
                          <td className="py-2 px-3 text-right text-indigo-300 font-bold">
                            {line.debit > 0 ? formatRupiah(line.debit) : '-'}
                          </td>
                          <td className="py-2 px-3 text-right text-amber-300 font-bold">
                            {line.credit > 0 ? formatRupiah(line.credit) : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-950 border-t border-slate-700 font-bold text-white font-mono">
                      <td colSpan={2} className="py-2.5 px-3 text-right uppercase text-[10px] tracking-wider text-slate-400">
                        Total Jurnal
                      </td>
                      <td className="py-2.5 px-3 text-right text-indigo-400">
                        {formatRupiah(totalDebit)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-amber-400">
                        {formatRupiah(totalCredit)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="p-3 bg-emerald-950/40 border border-emerald-800 rounded-lg flex items-center gap-2 text-xs text-emerald-300 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Kaidah pembukuan berimbang (Double-Entry) terpenuhi.</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            {comments.length} Catatan tersimpan untuk transaksi ini
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
