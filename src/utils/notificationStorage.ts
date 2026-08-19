import { AppNotification, TransactionComment, ReportComment, DatabaseMeta } from '../types';
import { getCurrentUserEmail, getCurrentUserName, getActiveDatabaseMeta } from './storage';

const STORAGE_KEY_NOTIFICATIONS = 'keuangan_app_notifications_v1';
const STORAGE_KEY_SOUND_ENABLED = 'keuangan_app_notif_sound_v1';

// In-memory subscribers for notification updates
type NotificationListener = (notifications: AppNotification[]) => void;
type NotificationToastListener = (notification: AppNotification) => void;

const notificationSubscribers = new Set<NotificationListener>();
const toastSubscribers = new Set<NotificationToastListener>();

export function isSoundNotificationEnabled(): boolean {
  const raw = localStorage.getItem(STORAGE_KEY_SOUND_ENABLED);
  return raw === null ? true : raw === 'true';
}

export function setSoundNotificationEnabled(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEY_SOUND_ENABLED, enabled ? 'true' : 'false');
}

/**
 * Play a gentle Web Audio API synthesizer chime when notifications arrive
 */
export function playNotificationSound(isReply: boolean = false): void {
  if (!isSoundNotificationEnabled()) return;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    if (isReply) {
      // Harmonic Ascending Dual-Chime for Replies (Reply / Jawaban)
      // Note 1: E5 (659.25Hz), Note 2: A5 (880Hz), Note 3: C#6 (1108.73Hz)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now);
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      osc1.frequency.exponentialRampToValueAtTime(1108.73, now + 0.28);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(440, now);
      osc2.frequency.exponentialRampToValueAtTime(554.37, now + 0.15);

      gainNode.gain.setValueAtTime(0.01, now);
      gainNode.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.7);
      osc2.stop(now + 0.7);
    } else {
      // Pleasant Bell Chime for Standard Comments
      // Note: C5 (523.25Hz) & G5 (783.99Hz)
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.08);

      gainNode.gain.setValueAtTime(0.01, now);
      gainNode.gain.linearRampToValueAtTime(0.15, now + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.55);
    }
  } catch (err) {
    // Gracefully ignore audio autoplay restrictions
    console.debug('Audio chime skipped:', err);
  }
}

export function loadNotifications(): AppNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to load notifications:', err);
    return [];
  }
}

export function saveNotifications(notifications: AppNotification[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(notifications.slice(0, 100))); // keep max 100
    notifySubscribers(notifications);
  } catch (err) {
    console.error('Failed to save notifications:', err);
  }
}

export function addNotification(notification: AppNotification, triggerToast: boolean = true): void {
  const current = loadNotifications();
  // Prevent duplicate notification by id
  if (current.some((n) => n.id === notification.id)) return;

  const updated = [notification, ...current].slice(0, 100);
  saveNotifications(updated);

  if (triggerToast) {
    playNotificationSound(
      notification.type === 'TRANSACTION_REPLY' || notification.type === 'REPORT_REPLY'
    );
    toastSubscribers.forEach((subscriber) => {
      try {
        subscriber(notification);
      } catch (e) {
        console.error('Toast subscriber error:', e);
      }
    });
  }
}

export function markNotificationAsRead(id: string): void {
  const current = loadNotifications();
  const updated = current.map((n) => (n.id === id ? { ...n, isRead: true } : n));
  saveNotifications(updated);
}

export function markAllNotificationsAsRead(): void {
  const current = loadNotifications();
  const updated = current.map((n) => ({ ...n, isRead: true }));
  saveNotifications(updated);
}

export function deleteNotification(id: string): void {
  const current = loadNotifications();
  const updated = current.filter((n) => n.id !== id);
  saveNotifications(updated);
}

export function clearAllNotifications(): void {
  saveNotifications([]);
}

export function getUnreadNotificationCount(): number {
  const current = loadNotifications();
  return current.filter((n) => !n.isRead).length;
}

function notifySubscribers(notifications: AppNotification[]) {
  notificationSubscribers.forEach((sub) => {
    try {
      sub(notifications);
    } catch (err) {
      console.error('Notification subscriber error:', err);
    }
  });
}

export function subscribeNotifications(callback: NotificationListener): () => void {
  notificationSubscribers.add(callback);
  callback(loadNotifications());
  return () => {
    notificationSubscribers.delete(callback);
  };
}

export function subscribeNotificationToasts(callback: NotificationToastListener): () => void {
  toastSubscribers.add(callback);
  return () => {
    toastSubscribers.delete(callback);
  };
}

const REPORT_NAMES: Record<string, string> = {
  'neraca': 'Posisi Keuangan (Neraca)',
  'laba-rugi': 'Penghasilan Komprehensif (Laba Rugi)',
  'trial-balance': 'Neraca Saldo (Trial Balance)',
  'buku-besar': 'Buku Besar (General Ledger)',
  'perubahan-modal': 'Perubahan Aset Neto (Modal)',
  'daftar-coa': 'Daftar Akun (COA)',
  'umum': 'Catatan Evaluasi Umum',
};

/**
 * Dispatch a notification for a Transaction Comment or Reply
 */
export function dispatchTransactionCommentNotification(
  comment: TransactionComment,
  parentComment?: TransactionComment | null,
  dbMeta?: DatabaseMeta | null,
  forceDirectReply: boolean = false
): void {
  const currentEmail = getCurrentUserEmail();
  const currentName = getCurrentUserName();

  const isReply = Boolean(comment.parentId || comment.replyToAuthor);
  const targetEmail = comment.replyToEmail?.trim().toLowerCase();
  const isDirectReplyToMe =
    forceDirectReply ||
    (isReply &&
      Boolean(
        (targetEmail && currentEmail && targetEmail === currentEmail) ||
          (comment.replyToAuthor && currentName && comment.replyToAuthor.trim().toLowerCase() === currentName.trim().toLowerCase())
      ));

  const notif: AppNotification = {
    id: `notif-trx-${comment.id}`,
    type: isReply ? 'TRANSACTION_REPLY' : 'NEW_TRANSACTION_COMMENT',
    databaseId: comment.databaseId || dbMeta?.id || 'db-default',
    databaseName: dbMeta?.name || 'Database Keuangan',
    targetId: comment.transactionId,
    targetNo: comment.transactionNo || 'Transaksi',
    authorName: comment.authorName || 'Reviewer',
    authorEmail: comment.authorEmail,
    authorRole: comment.authorRole || 'Peninjau',
    content: comment.content,
    createdAt: comment.createdAt || new Date().toISOString(),
    isRead: false,
    parentId: comment.parentId,
    replyToAuthor: comment.replyToAuthor,
    replyToEmail: comment.replyToEmail,
    isDirectReplyToMe: isDirectReplyToMe,
    parentCommentPreview: parentComment?.content || undefined,
  };

  addNotification(notif, true);
}

/**
 * Dispatch a notification for a Report Comment or Reply
 */
export function dispatchReportCommentNotification(
  comment: ReportComment,
  parentComment?: ReportComment | null,
  dbMeta?: DatabaseMeta | null,
  forceDirectReply: boolean = false
): void {
  const currentEmail = getCurrentUserEmail();
  const currentName = getCurrentUserName();

  const isReply = Boolean(comment.parentId || comment.replyToAuthor);
  const targetEmail = comment.replyToEmail?.trim().toLowerCase();
  const isDirectReplyToMe =
    forceDirectReply ||
    (isReply &&
      Boolean(
        (targetEmail && currentEmail && targetEmail === currentEmail) ||
          (comment.replyToAuthor && currentName && comment.replyToAuthor.trim().toLowerCase() === currentName.trim().toLowerCase())
      ));

  const reportTitle = REPORT_NAMES[comment.reportType] || 'Laporan Keuangan';

  const notif: AppNotification = {
    id: `notif-rep-${comment.id}`,
    type: isReply ? 'REPORT_REPLY' : 'NEW_REPORT_COMMENT',
    databaseId: comment.databaseId || dbMeta?.id || 'db-default',
    databaseName: dbMeta?.name || 'Database Keuangan',
    targetId: comment.reportType,
    targetNo: reportTitle,
    authorName: comment.authorName || 'Reviewer',
    authorEmail: comment.authorEmail,
    authorRole: comment.authorRole || 'Peninjau',
    content: comment.content,
    createdAt: comment.createdAt || new Date().toISOString(),
    isRead: false,
    parentId: comment.parentId,
    replyToAuthor: comment.replyToAuthor,
    replyToEmail: comment.replyToEmail,
    isDirectReplyToMe: isDirectReplyToMe,
    parentCommentPreview: parentComment?.content || undefined,
  };

  addNotification(notif, true);
}
