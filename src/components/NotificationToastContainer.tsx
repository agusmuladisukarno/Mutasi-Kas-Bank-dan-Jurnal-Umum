import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Reply,
  CornerDownRight,
  X,
  Eye,
  Check,
  Volume2,
  VolumeX,
  Bell,
  Clock,
  ShieldCheck,
  FileCheck2,
  UserCheck,
  Users,
  Handshake,
  ArrowRight,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { AppNotification } from '../types';
import {
  subscribeNotificationToasts,
  markNotificationAsRead,
  isSoundNotificationEnabled,
  setSoundNotificationEnabled,
} from '../utils/notificationStorage';

interface NotificationToastContainerProps {
  onOpenTransactionComment: (transactionId: string) => void;
  onOpenReportComment: (reportType: string) => void;
}

interface ActiveToast {
  notif: AppNotification;
  addedAt: number;
  durationMs: number;
}

export const NotificationToastContainer: React.FC<NotificationToastContainerProps> = ({
  onOpenTransactionComment,
  onOpenReportComment,
}) => {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(isSoundNotificationEnabled());
  const [hoveredToastId, setHoveredToastId] = useState<string | null>(null);

  // Subscribe to new toast notifications
  useEffect(() => {
    const unsubscribe = subscribeNotificationToasts((newNotif) => {
      setToasts((prev) => {
        // Prevent duplicate popup
        if (prev.some((t) => t.notif.id === newNotif.id)) return prev;
        const fresh: ActiveToast = {
          notif: newNotif,
          addedAt: Date.now(),
          durationMs: 8000, // 8 seconds auto dismiss
        };
        return [fresh, ...prev].slice(0, 3); // Max 3 popups on screen
      });
    });

    return () => unsubscribe();
  }, []);

  // Countdown timer for auto-dismiss
  useEffect(() => {
    if (toasts.length === 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setToasts((prev) =>
        prev.filter((item) => {
          if (hoveredToastId === item.notif.id) return true; // pause when user hovers
          return now - item.addedAt < item.durationMs;
        })
      );
    }, 400);

    return () => clearInterval(interval);
  }, [toasts.length, hoveredToastId]);

  const handleDismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.notif.id !== id));
  };

  const handleActionClick = (notif: AppNotification) => {
    markNotificationAsRead(notif.id);
    handleDismiss(notif.id);

    if (notif.type === 'NEW_TRANSACTION_COMMENT' || notif.type === 'TRANSACTION_REPLY') {
      onOpenTransactionComment(notif.targetId);
    } else {
      onOpenReportComment(notif.targetId);
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundNotificationEnabled(next);
  };

  if (toasts.length === 0) return null;

  return (
    <aside
      aria-label="Pemberitahuan Sistem"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 max-w-sm sm:max-w-md w-full px-3 sm:px-0 pointer-events-none"
    >
      {/* Sound Settings Quick Pill */}
      <div className="flex justify-end pointer-events-auto">
        <button
          type="button"
          onClick={handleToggleSound}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full text-[11px] font-medium border border-slate-700 shadow-md backdrop-blur-md transition-all cursor-pointer"
          title={soundEnabled ? 'Matikan Suara Notifikasi' : 'Aktifkan Suara Notifikasi'}
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Suara Aktif</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              <span>Suara Bisu</span>
            </>
          )}
        </button>
      </div>

      {toasts.map(({ notif, addedAt, durationMs }) => {
        const isReply = notif.type === 'TRANSACTION_REPLY' || notif.type === 'REPORT_REPLY';
        const isTransaction = notif.type === 'NEW_TRANSACTION_COMMENT' || notif.type === 'TRANSACTION_REPLY';

        return (
          <div
            key={notif.id}
            onMouseEnter={() => setHoveredToastId(notif.id)}
            onMouseLeave={() => setHoveredToastId(null)}
            className={`pointer-events-auto rounded-2xl shadow-2xl transition-all duration-300 transform translate-y-0 relative overflow-hidden backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 ${
              isReply
                ? 'bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 border-2 border-indigo-500/80 shadow-indigo-950/70'
                : 'bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border-2 border-emerald-500/80 shadow-emerald-950/60'
            }`}
          >
            {/* Top Accent Glow Bar */}
            <div
              className={`h-1.5 w-full ${
                isReply
                  ? 'bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 animate-pulse'
                  : 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400'
              }`}
            />

            <div className="p-3.5 sm:p-4">
              {/* Header Badge & Close Button */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {isReply ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-500/30 text-indigo-200 border border-indigo-400/50 shadow-sm">
                      <Reply className="w-3 h-3 text-indigo-300" />
                      Balasan Jawaban (Reply)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/30 text-emerald-200 border border-emerald-400/50 shadow-sm">
                      <MessageSquare className="w-3 h-3 text-emerald-300" />
                      Komentar Baru
                    </span>
                  )}

                  {/* Target Scope Pill */}
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                    {isTransaction ? 'Transaksi' : 'Laporan'}
                  </span>

                  {notif.isDirectReplyToMe && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 animate-pulse">
                      ✨ Khusus Untuk Anda
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDismiss(notif.id)}
                  className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Tutup Notifikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Target Title & Sub-header */}
              <div className="mt-2 text-xs">
                <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                  <span className="text-slate-400 text-[11px]">Pada:</span>
                  <span className="font-bold text-white font-mono bg-slate-800/80 px-1.5 py-0.5 rounded border border-slate-700/60">
                    {notif.targetNo}
                  </span>
                </div>
              </div>

              {/* Sender & Context Info */}
              <div className="mt-2.5 flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-inner ${
                    isReply
                      ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white'
                      : 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                  }`}
                >
                  {notif.authorName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-sm text-white truncate max-w-[140px]">
                      {notif.authorName}
                    </span>
                    {notif.authorRole && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 font-medium truncate">
                        {notif.authorRole}
                      </span>
                    )}
                  </div>
                  {isReply && notif.replyToAuthor && (
                    <div className="flex items-center gap-1 text-[11px] text-indigo-300 mt-0.5">
                      <CornerDownRight className="w-3 h-3 shrink-0 text-indigo-400" />
                      <span className="truncate">
                        Membalas{' '}
                        <strong className="text-white">
                          {notif.isDirectReplyToMe ? 'komentar Anda' : `@${notif.replyToAuthor}`}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Parent Message Snippet if available */}
              {isReply && notif.parentCommentPreview && (
                <div className="mt-2 bg-indigo-950/40 border-l-2 border-indigo-400 px-2.5 py-1 text-[11px] text-slate-300 italic line-clamp-1 rounded-r">
                  "{notif.parentCommentPreview}"
                </div>
              )}

              {/* Message Content Quote */}
              <div
                className={`mt-2 p-2.5 rounded-xl text-xs leading-relaxed ${
                  isReply
                    ? 'bg-indigo-900/30 text-indigo-100 border border-indigo-500/40'
                    : 'bg-slate-800/80 text-slate-200 border border-slate-700/60'
                }`}
              >
                <p className="line-clamp-3 break-words font-medium">"{notif.content}"</p>
              </div>

              {/* Action Buttons */}
              <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Baru saja
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationAsRead(notif.id);
                      handleDismiss(notif.id);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Tandai Dibaca
                  </button>

                  <button
                    type="button"
                    onClick={() => handleActionClick(notif)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white shadow-md active:scale-95 transition-all cursor-pointer ${
                      isReply
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border border-indigo-400/50 shadow-indigo-950/50'
                        : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border border-emerald-400/50 shadow-emerald-950/50'
                    }`}
                  >
                    {isReply ? (
                      <>
                        <Reply className="w-3.5 h-3.5 text-indigo-200" />
                        <span>Buka & Balas</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-200" />
                        <span>Lihat & Tanggapi</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </aside>
  );
};
