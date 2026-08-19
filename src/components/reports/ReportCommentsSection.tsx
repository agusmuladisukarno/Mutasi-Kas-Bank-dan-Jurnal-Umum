import React, { useState, useEffect } from 'react';
import { ReportComment } from '../../types';
import {
  loadReportComments,
  saveReportComments,
  getActiveDatabaseId,
  loadAccounts,
  loadTransactions,
  loadTransactionComments,
  getUserDesignatedRole,
  loadDatabases,
} from '../../utils/storage';
import { syncDataToCloud } from '../../utils/firestoreSync';
import { dispatchReportCommentNotification } from '../../utils/notificationStorage';
import {
  MessageSquare,
  Send,
  Trash2,
  UserCheck,
  ShieldCheck,
  FileCheck2,
  Clock,
  Printer,
  Handshake,
  Users,
  Reply,
  CornerDownRight,
  X,
} from 'lucide-react';

interface ReportCommentsSectionProps {
  activeReport: string;
  activeReportLabel: string;
  currentUserEmail?: string | null;
  currentUserName?: string | null;
  databaseId?: string;
  onCommentsChange?: (comments: ReportComment[]) => void;
}

const REPORT_TYPE_LABELS: Record<string, string> = {
  'neraca': 'Posisi Keuangan (Neraca)',
  'laba-rugi': 'Penghasilan Komprehensif (Laba Rugi)',
  'trial-balance': 'Neraca Saldo (Trial Balance)',
  'buku-besar': 'Buku Besar (General Ledger)',
  'perubahan-modal': 'Perubahan Aset Neto (Modal)',
  'daftar-coa': 'Daftar Akun (COA)',
  'umum': 'Catatan Evaluasi Umum',
};

const ROLE_OPTIONS = [
  { value: 'Dewan Pengawas', label: 'Dewan Pengawas / Pembina', icon: ShieldCheck, color: 'bg-amber-900/40 text-amber-300 border-amber-700/50' },
  { value: 'Auditor Independen', label: 'Auditor Independen', icon: FileCheck2, color: 'bg-purple-900/40 text-purple-300 border-purple-700/50' },
  { value: 'Pengurus Organisasi', label: 'Pengurus Organisasi', icon: UserCheck, color: 'bg-indigo-900/40 text-indigo-300 border-indigo-700/50' },
  { value: 'Mitra', label: 'Mitra Kerjasama / Donatur', icon: Handshake, color: 'bg-teal-900/40 text-teal-300 border-teal-700/50' },
  { value: 'Anggota', label: 'Anggota Organisasi', icon: Users, color: 'bg-cyan-900/40 text-cyan-300 border-cyan-700/50' },
  { value: 'Manajer Keuangan', label: 'Manajer Keuangan', icon: UserCheck, color: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50' },
  { value: 'Staff Akuntansi', label: 'Staff Akuntansi', icon: UserCheck, color: 'bg-sky-900/40 text-sky-300 border-sky-700/50' },
];

export const ReportCommentsSection: React.FC<ReportCommentsSectionProps> = ({
  activeReport,
  activeReportLabel,
  currentUserEmail,
  currentUserName,
  databaseId,
  onCommentsChange,
}) => {
  const targetDbId = databaseId || getActiveDatabaseId();
  const allDbs = loadDatabases();
  const activeDbMeta = allDbs.find((d) => d.id === targetDbId);
  const effectiveRole = getUserDesignatedRole(activeDbMeta, currentUserEmail || undefined);

  const [comments, setComments] = useState<ReportComment[]>([]);
  const [filterMode, setFilterMode] = useState<'current' | 'all'>('current');
  const [includeInPrint, setIncludeInPrint] = useState<boolean>(true);

  // Main comment form state
  const [content, setContent] = useState('');
  const [authorName, setAuthorName] = useState(
    currentUserName || (currentUserEmail ? currentUserEmail.split('@')[0] : 'Reviewer')
  );
  const [selectedReportType, setSelectedReportType] = useState<string>(activeReport);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Reply form state
  const [replyingTo, setReplyingTo] = useState<ReportComment | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [replyAuthorName, setReplyAuthorName] = useState(
    currentUserName || (currentUserEmail ? currentUserEmail.split('@')[0] : 'Reviewer')
  );

  // Character limit calculation (Strict 140 chars)
  const MAX_CHARS = 140;
  const remainingChars = MAX_CHARS - content.length;
  const replyRemainingChars = MAX_CHARS - replyContent.length;

  // Load comments on mount or db change
  useEffect(() => {
    const loaded = loadReportComments(targetDbId);
    setComments(loaded);
    if (onCommentsChange) onCommentsChange(loaded);
  }, [targetDbId]);

  // Sync selected report when tab changes
  useEffect(() => {
    setSelectedReportType(activeReport);
  }, [activeReport]);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    // Strict safety truncate to 140 characters
    const safeContent = content.trim().slice(0, MAX_CHARS);

    const newComment: ReportComment = {
      id: `comm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      databaseId: targetDbId,
      reportType: selectedReportType as any,
      authorName: authorName.trim() || 'Reviewer',
      authorEmail: currentUserEmail || undefined,
      authorRole: effectiveRole,
      content: safeContent,
      createdAt: new Date().toISOString(),
    };

    const updated = [newComment, ...comments];
    setComments(updated);
    saveReportComments(updated, targetDbId);
    syncDataToCloud(
      targetDbId,
      loadAccounts(targetDbId),
      loadTransactions(targetDbId),
      loadTransactionComments(targetDbId),
      updated
    );

    // Dispatch notification
    dispatchReportCommentNotification(newComment, null, activeDbMeta);

    if (onCommentsChange) onCommentsChange(updated);

    // Reset input
    setContent('');
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingTo || !replyContent.trim()) return;

    const safeReply = replyContent.trim().slice(0, MAX_CHARS);

    const newReply: ReportComment = {
      id: `comm-reply-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      databaseId: targetDbId,
      reportType: replyingTo.reportType,
      authorName: replyAuthorName.trim() || 'Reviewer',
      authorEmail: currentUserEmail || undefined,
      authorRole: effectiveRole,
      content: safeReply,
      createdAt: new Date().toISOString(),
      parentId: replyingTo.parentId || replyingTo.id, // attach to root thread
      replyToAuthor: replyingTo.authorName,
      replyToEmail: replyingTo.authorEmail,
    };

    const updated = [...comments, newReply];
    setComments(updated);
    saveReportComments(updated, targetDbId);
    syncDataToCloud(
      targetDbId,
      loadAccounts(targetDbId),
      loadTransactions(targetDbId),
      loadTransactionComments(targetDbId),
      updated
    );

    // Dispatch reply notification
    dispatchReportCommentNotification(newReply, replyingTo, activeDbMeta);

    if (onCommentsChange) onCommentsChange(updated);

    // Reset reply form
    setReplyingTo(null);
    setReplyContent('');
  };

  const handleDeleteComment = (id: string) => {
    // Delete target comment and its direct replies if it's a parent
    const updated = comments.filter((c) => c.id !== id && c.parentId !== id);
    setComments(updated);
    saveReportComments(updated, targetDbId);
    syncDataToCloud(
      targetDbId,
      loadAccounts(targetDbId),
      loadTransactions(targetDbId),
      loadTransactionComments(targetDbId),
      updated
    );
    if (onCommentsChange) onCommentsChange(updated);
    setDeleteConfirmId(null);
  };

  // Filter root comments for display
  const rootComments = comments.filter((c) => {
    if (c.parentId) return false;
    if (filterMode === 'current') {
      return c.reportType === activeReport || c.reportType === 'umum';
    }
    return true;
  });

  const getRepliesForComment = (rootId: string) => {
    return comments
      .filter((c) => c.parentId === rootId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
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
    <div className="mt-8 space-y-6">
      {/* Interactive Screen UI */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg print:hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-800/80 border-b border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600/20 text-emerald-400 rounded-lg border border-emerald-500/30">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Catatan & Komentar Evaluasi Pengawas</h3>
                <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2 py-0.5 rounded-full font-semibold border border-emerald-500/30">
                  {comments.length} Catatan &amp; Balasan
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Ruang komunikasi, konfirmasi, dan balasan (reply) review pengawas / auditor (Maks. 140 karakter).
              </p>
            </div>
          </div>

          {/* Filter & Print Switch */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setFilterMode('current')}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  filterMode === 'current' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Khusus Laporan Ini
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  filterMode === 'all' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Semua ({rootComments.length})
              </button>
            </div>

            <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-slate-300 cursor-pointer hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={includeInPrint}
                onChange={(e) => setIncludeInPrint(e.target.checked)}
                className="w-3.5 h-3.5 accent-emerald-500 rounded cursor-pointer"
              />
              <Printer className="w-3.5 h-3.5 text-slate-400" />
              <span>Cetak di Laporan</span>
            </label>
          </div>
        </div>

        {/* New Comment Form */}
        <form onSubmit={handleAddComment} className="p-6 border-b border-slate-800/80 bg-slate-900/40">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Author Name with Role Badge */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-300">
                    Nama Penulis / Reviewer
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-medium">Peran:</span>
                    {getRoleBadge(effectiveRole)}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Misal: Drs. H. Achmad / Auditor"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Target Report Scope */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Kaitkan dengan Laporan
                </label>
                <select
                  value={selectedReportType}
                  onChange={(e) => setSelectedReportType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value={activeReport}>{REPORT_TYPE_LABELS[activeReport] || activeReportLabel} (Laporan Ini)</option>
                  <option value="umum">Catatan Umum / Rekomendasi Keseluruhan</option>
                  <option value="neraca">Neraca Keuangan</option>
                  <option value="laba-rugi">Laporan Laba Rugi</option>
                  <option value="trial-balance">Neraca Saldo</option>
                  <option value="buku-besar">Buku Besar</option>
                  <option value="perubahan-modal">Perubahan Aset Neto (Modal)</option>
                  <option value="daftar-coa">Daftar Akun (COA)</option>
                </select>
              </div>
            </div>

            {/* Comment Textarea with Strict 140 Limit */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Tulis Catatan / Komentar Review
                </label>
                {/* 140-char Counter */}
                <span
                  className={`text-xs font-mono font-medium px-2 py-0.5 rounded transition-colors ${
                    remainingChars <= 10
                      ? 'bg-rose-900/50 text-rose-300 border border-rose-700/50'
                      : remainingChars <= 30
                      ? 'bg-amber-900/50 text-amber-300 border border-amber-700/50'
                      : 'text-slate-400'
                  }`}
                >
                  {remainingChars} / {MAX_CHARS} karakter tersisa
                </span>
              </div>
              <textarea
                rows={2}
                maxLength={MAX_CHARS}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Contoh: Saldo kas bank sudah diverifikasi sesuai rekening koran per 31 Desember. (Maks. 140 karakter)"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none transition-colors"
              />
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500">
                💡 Setiap catatan dapat dibalas (*reply*) oleh sesama pengawas, akuntan, atau mitra.
              </span>
              <button
                type="submit"
                disabled={!content.trim() || content.length > MAX_CHARS}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim Catatan (140 Karakter)</span>
              </button>
            </div>
          </div>
        </form>

        {/* Comment List with Threads */}
        <div className="p-6">
          {rootComments.length === 0 ? (
            <div className="text-center py-8 px-4 border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
              <MessageSquare className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium text-slate-400">Belum ada catatan review untuk laporan ini.</p>
              <p className="text-xs text-slate-500 mt-1">
                Gunakan formulir di atas untuk menambahkan catatan evaluasi pengawas atau auditor (maks 140 karakter).
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {rootComments.map((comm) => {
                const replies = getRepliesForComment(comm.id);
                const isReplyingToThis = replyingTo?.id === comm.id || (replyingTo?.parentId === comm.id);

                return (
                  <div
                    key={comm.id}
                    className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl hover:border-slate-700 transition-all space-y-3"
                  >
                    {/* Root Comment Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Avatar initial */}
                        <div className="w-8 h-8 rounded-full bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                          {comm.authorName.charAt(0).toUpperCase()}
                        </div>

                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white">{comm.authorName}</span>
                            {getRoleBadge(comm.authorRole)}
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                              📑 {REPORT_TYPE_LABELS[comm.reportType] || comm.reportType}
                            </span>
                          </div>

                          {/* Comment Content */}
                          <p className="text-sm text-slate-200 leading-relaxed break-words bg-slate-900/50 p-2.5 rounded-lg border border-slate-800/80 mt-1.5 font-sans">
                            &ldquo;{comm.content}&rdquo;
                          </p>

                          {/* Footer Actions: Timestamp & Reply Button */}
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{formatDateIndo(comm.createdAt)}</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setReplyingTo(comm);
                                setReplyContent('');
                              }}
                              className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold transition-colors cursor-pointer px-2 py-0.5 rounded hover:bg-emerald-950/50 border border-emerald-900/40"
                              title={`Balas komentar dari ${comm.authorName}`}
                            >
                              <Reply className="w-3 h-3" />
                              <span>Balas</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Delete Action */}
                      <div className="shrink-0">
                        {deleteConfirmId === comm.id ? (
                          <div className="flex items-center gap-1.5 bg-rose-950/80 p-1.5 rounded-lg border border-rose-800">
                            <span className="text-[10px] text-rose-300 font-medium">Hapus?</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comm.id)}
                              className="px-2 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(comm.id)}
                            title="Hapus catatan"
                            className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Replies Thread List */}
                    {replies.length > 0 && (
                      <div className="pl-6 sm:pl-8 border-l-2 border-slate-800 space-y-2.5 pt-1 mt-2">
                        {replies.map((rep) => (
                          <div
                            key={rep.id}
                            className="p-3 bg-slate-900/90 border border-slate-800/90 rounded-xl space-y-1.5 hover:border-slate-700 transition-all"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <div className="w-6 h-6 rounded-full bg-emerald-700/30 border border-emerald-500/30 text-emerald-300 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                  {rep.authorName.charAt(0).toUpperCase()}
                                </div>
                                <div className="space-y-1 flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-white">{rep.authorName}</span>
                                    {getRoleBadge(rep.authorRole)}
                                    {rep.replyToAuthor && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/60">
                                        <CornerDownRight className="w-2.5 h-2.5" />
                                        @{rep.replyToAuthor}
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-xs text-slate-200 leading-relaxed break-words bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                                    &ldquo;{rep.content}&rdquo;
                                  </p>

                                  <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-0.5">
                                    <div className="flex items-center gap-1">
                                      <Clock className="w-2.5 h-2.5" />
                                      <span>{formatDateIndo(rep.createdAt)}</span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyingTo(rep);
                                        setReplyContent('');
                                      }}
                                      className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold transition-colors cursor-pointer"
                                      title={`Balas komentar ${rep.authorName}`}
                                    >
                                      <Reply className="w-2.5 h-2.5" />
                                      <span>Balas</span>
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Delete Reply */}
                              <div className="shrink-0">
                                {deleteConfirmId === rep.id ? (
                                  <div className="flex items-center gap-1 bg-rose-950/80 p-1 rounded border border-rose-800">
                                    <span className="text-[9px] text-rose-300">Hapus?</span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(rep.id)}
                                      className="px-1.5 py-0.2 bg-rose-600 hover:bg-rose-500 text-white rounded text-[9px] font-bold cursor-pointer"
                                    >
                                      Ya
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteConfirmId(null)}
                                      className="px-1.5 py-0.2 bg-slate-800 text-slate-300 rounded text-[9px] cursor-pointer"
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

                    {/* Inline Reply Composer */}
                    {isReplyingToThis && (
                      <form
                        onSubmit={handleSendReply}
                        className="pl-6 sm:pl-8 border-l-2 border-emerald-500/80 pt-2 mt-2 space-y-2.5 animate-in fade-in duration-150"
                      >
                        <div className="p-3 bg-slate-900 border border-emerald-500/40 rounded-xl space-y-2 shadow-inner">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
                              <Reply className="w-3.5 h-3.5" />
                              <span>Membalas @{replyingTo.authorName}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setReplyingTo(null)}
                              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Batal balas"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-semibold text-slate-400">
                                Nama Anda
                              </label>
                              <input
                                type="text"
                                required
                                value={replyAuthorName}
                                onChange={(e) => setReplyAuthorName(e.target.value)}
                                placeholder="Nama Anda"
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="flex items-end justify-between pb-1 text-[11px]">
                              <span className="text-slate-400 text-[10px]">Peran:</span>
                              {getRoleBadge(effectiveRole)}
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-[10px] font-semibold text-slate-400">
                                Isi Balasan (Maks. 140 karakter)
                              </label>
                              <span
                                className={`text-[10px] font-mono font-medium px-1.5 py-0.2 rounded ${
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
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setReplyingTo(null)}
                              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              disabled={!replyContent.trim() || replyContent.length > MAX_CHARS}
                              className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm transition-colors cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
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

      {/* Official Print & PDF Section (Rendered on Printout if enabled) */}
      {includeInPrint && rootComments.length > 0 && (
        <div className="hidden print:block mt-8 pt-4 border-t-2 border-slate-400 page-break-inside-avoid">
          <div className="mb-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
              Catatan &amp; Evaluasi Pengawas / Auditor:
            </h4>
          </div>
          <div className="space-y-3">
            {rootComments.map((comm, idx) => {
              const replies = getRepliesForComment(comm.id);
              return (
                <div key={comm.id} className="text-xs text-slate-800 border-l-2 border-slate-600 pl-3 py-1 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 mb-0.5">
                    <span className="font-bold text-slate-900">
                      {idx + 1}. {comm.authorName} ({comm.authorRole || 'Pengawas'})
                    </span>
                    <span>{formatDateIndo(comm.createdAt)}</span>
                  </div>
                  <p className="italic text-slate-800">&ldquo;{comm.content}&rdquo;</p>

                  {/* Print Replies */}
                  {replies.length > 0 && (
                    <div className="pl-4 mt-1 border-l border-slate-400 space-y-1">
                      {replies.map((rep) => (
                        <div key={rep.id} className="text-[11px] text-slate-700">
                          <span className="font-bold text-slate-800">
                            ↳ Balasan oleh {rep.authorName} ({rep.authorRole || 'Reviewer'}) {rep.replyToAuthor ? `untuk @${rep.replyToAuthor}` : ''}:
                          </span>{' '}
                          <span className="italic">&ldquo;{rep.content}&rdquo;</span>{' '}
                          <span className="text-[10px] text-slate-500">({formatDateIndo(rep.createdAt)})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
