import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  MessageSquare,
  Reply,
  CornerDownRight,
  Check,
  CheckCheck,
  Trash2,
  X,
  Clock,
  ShieldCheck,
  FileCheck2,
  UserCheck,
  ExternalLink,
  Volume2,
  VolumeX,
  Filter,
} from 'lucide-react';
import { AppNotification, DatabaseMeta } from '../types';
import {
  loadNotifications,
  subscribeNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
  isSoundNotificationEnabled,
  setSoundNotificationEnabled,
} from '../utils/notificationStorage';
import { getCurrentUserEmail, getCurrentUserName, getActiveDatabaseMeta } from '../utils/storage';

interface NotificationPanelProps {
  onOpenTransactionComment: (transactionId: string) => void;
  onOpenReportComment: (reportType: string) => void;
  activeDatabase?: DatabaseMeta;
  currentUserEmail?: string | null;
  isDeveloper?: boolean;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({
  onOpenTransactionComment,
  onOpenReportComment,
  activeDatabase,
  currentUserEmail,
  isDeveloper,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'replies' | 'transactions' | 'reports'>('all');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(isSoundNotificationEnabled());
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeNotifications((notifs) => {
      setNotifications(notifs);
    });
    return () => unsubscribe();
  }, []);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filteredNotifications = notifications.filter((n) => {
    if (filterTab === 'replies') {
      return n.type === 'TRANSACTION_REPLY' || n.type === 'REPORT_REPLY';
    }
    if (filterTab === 'transactions') {
      return n.type === 'NEW_TRANSACTION_COMMENT' || n.type === 'TRANSACTION_REPLY';
    }
    if (filterTab === 'reports') {
      return n.type === 'NEW_REPORT_COMMENT' || n.type === 'REPORT_REPLY';
    }
    return true;
  });

  const handleNotificationClick = (notif: AppNotification) => {
    markNotificationAsRead(notif.id);
    setIsOpen(false);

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

  return (
    <div className="relative" ref={panelRef}>
      {/* Header Notification Bell Button */}
      <button
        type="button"
        id="btn-notification-bell"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-xl transition-all border cursor-pointer ${
          isOpen
            ? 'bg-black text-amber-300 border-amber-400 shadow-md ring-2 ring-amber-400/40'
            : 'bg-black/30 hover:bg-black/50 text-white border-white/30 hover:border-white/60'
        }`}
        title="Pemberitahuan & Komentar"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 bg-rose-500 text-white font-extrabold text-[10px] rounded-full border-2 border-slate-900 shadow-md animate-pulse min-w-[18px] text-center leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown Modal */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[420px] bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl z-50 overflow-hidden text-white animate-in fade-in slide-in-from-top-3 backdrop-blur-xl">
          {/* Header */}
          <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-red-950/80 rounded-lg border border-red-800 text-red-300">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  Notifikasi Komentar & Balasan
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-md bg-rose-500/30 text-rose-300 text-[10px] font-bold border border-rose-500/40">
                      {unreadCount} baru
                    </span>
                  )}
                </h2>
                <p className="text-[11px] text-slate-400">
                  Pemberitahuan tanggapan transaksi & laporan
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleSound}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title={soundEnabled ? 'Suara Notifikasi Aktif' : 'Suara Notifikasi Bisu'}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Sub-tabs */}
          <div className="flex items-center p-1.5 bg-slate-900/90 border-b border-slate-800 gap-1 text-xs">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-center transition-all cursor-pointer text-[11px] ${
                filterTab === 'all'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Semua ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('replies')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-center transition-all cursor-pointer text-[11px] flex items-center justify-center gap-1 ${
                filterTab === 'replies'
                  ? 'bg-indigo-900/60 text-indigo-200 border border-indigo-700/60 shadow-sm'
                  : 'text-slate-400 hover:text-indigo-300'
              }`}
            >
              <Reply className="w-3 h-3 text-indigo-400" />
              Balasan
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('transactions')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-center transition-all cursor-pointer text-[11px] ${
                filterTab === 'transactions'
                  ? 'bg-emerald-900/60 text-emerald-200 border border-emerald-700/60 shadow-sm'
                  : 'text-slate-400 hover:text-emerald-300'
              }`}
            >
              Transaksi
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('reports')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-center transition-all cursor-pointer text-[11px] ${
                filterTab === 'reports'
                  ? 'bg-sky-900/60 text-sky-200 border border-sky-700/60 shadow-sm'
                  : 'text-slate-400 hover:text-sky-300'
              }`}
            >
              Laporan
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-800/80">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-600 opacity-50" />
                <p className="text-xs font-semibold text-slate-300">Belum ada notifikasi</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Komentar dan balasan baru akan muncul di sini secara otomatis.
                </p>
              </div>
            ) : (
              filteredNotifications.map((notif) => {
                const isReply = notif.type === 'TRANSACTION_REPLY' || notif.type === 'REPORT_REPLY';

                return (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3 transition-colors cursor-pointer relative group flex gap-3 ${
                      notif.isRead
                        ? 'bg-slate-900/40 hover:bg-slate-800/60 opacity-80 hover:opacity-100'
                        : isReply
                        ? 'bg-indigo-950/30 hover:bg-indigo-950/60 border-l-4 border-indigo-400'
                        : 'bg-emerald-950/20 hover:bg-emerald-950/40 border-l-4 border-emerald-400'
                    }`}
                  >
                    {/* Icon Avatar */}
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 shadow-sm ${
                        isReply
                          ? 'bg-indigo-700 text-white'
                          : 'bg-emerald-700 text-white'
                      }`}
                    >
                      {isReply ? (
                        <Reply className="w-4 h-4 text-white" />
                      ) : (
                        <MessageSquare className="w-4 h-4 text-white" />
                      )}
                    </div>

                    {/* Content Body */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-white truncate max-w-[130px]">
                            {notif.authorName}
                          </span>
                          {notif.authorRole && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                              {notif.authorRole}
                            </span>
                          )}
                        </div>

                        <span className="text-[10px] text-slate-400 font-mono shrink-0">
                          {new Date(notif.createdAt).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {/* Reply Context Info */}
                      {isReply && notif.replyToAuthor && (
                        <p className="text-[10px] text-indigo-300 font-medium flex items-center gap-1 mt-0.5">
                          <CornerDownRight className="w-2.5 h-2.5" />
                          <span>
                            Membalas{' '}
                            <strong className="text-white">
                              {notif.isDirectReplyToMe ? 'Anda' : `@${notif.replyToAuthor}`}
                            </strong>
                          </span>
                        </p>
                      )}

                      {/* Content snippet */}
                      <p className="text-xs text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                        "{notif.content}"
                      </p>

                      {/* Target Pill */}
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60 truncate max-w-[200px]">
                          {notif.targetNo}
                        </span>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(notif.id);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-400 rounded transition-colors"
                            title="Hapus Notifikasi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Actions */}
          {notifications.length > 0 && (
            <div className="p-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <button
                type="button"
                onClick={markAllNotificationsAsRead}
                className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer font-medium"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Tandai Semua Dibaca</span>
              </button>

              <button
                type="button"
                onClick={clearAllNotifications}
                className="flex items-center gap-1.5 hover:text-rose-400 transition-colors cursor-pointer font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Bersihkan Riwayat</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
