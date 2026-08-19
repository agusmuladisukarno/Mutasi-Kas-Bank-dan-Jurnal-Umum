import React from 'react';
import {
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  BookOpen,
  Building2,
  Database,
  ChevronDown,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Ticket,
  Crown,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { TransactionType, DatabaseMeta } from '../types';
import { isDeveloperOrEditor, getUserSubscription } from '../utils/billingStorage';
import { NotificationPanel } from './NotificationPanel';

interface HeaderProps {
  currentUser?: User | null;
  onLogout?: () => void;
  activeDatabase?: DatabaseMeta;
  onOpenDatabaseManager: () => void;
  onOpenTransactionForm: (type: TransactionType) => void;
  onResetData?: () => void;
  onQuickNav: (tab: string) => void;
  onOpenSubscriptionManager: () => void;
  onOpenUserBilling: () => void;
  onOpenDeveloperDashboard?: () => void;
  onOpenTransactionComment?: (transactionId: string) => void;
  onOpenReportComment?: (reportType: string) => void;
  onOpenCutOffModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onLogout,
  activeDatabase,
  onOpenDatabaseManager,
  onOpenTransactionForm,
  onResetData,
  onQuickNav,
  onOpenSubscriptionManager,
  onOpenUserBilling,
  onOpenDeveloperDashboard,
  onOpenTransactionComment,
  onOpenReportComment,
  onOpenCutOffModal,
}) => {
  const isDevOrEditor = isDeveloperOrEditor(currentUser?.email);
  const userSub = currentUser?.email ? getUserSubscription(currentUser.email, currentUser.displayName || undefined) : null;
  const isCutOffActive = Boolean(activeDatabase?.cutOffEnabled && activeDatabase?.cutOffDate);

  return (
    <header className="bg-gradient-to-r from-red-700 via-red-600 to-red-800 text-white border-b border-red-900 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center justify-between py-3.5 gap-4">
          {/* Logo, Title & Database Switcher */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <div className="p-1.5 bg-slate-950 rounded-xl shadow-lg shadow-red-950/40 flex items-center justify-center shrink-0 border border-slate-800">
              <img src="/app-logo.svg" alt="App Logo" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  Mutasi Kas Bank & Jurnal Umum
                </h1>
                <span className="px-2.5 py-0.5 text-[10px] font-bold bg-white/20 text-white border border-white/30 rounded-full uppercase flex items-center gap-1.5 backdrop-blur-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
                  Firebase Cloud Live
                </span>
              </div>
              <p className="text-xs text-red-100 mt-0.5">
                Aplikasi Double Pembukuan Sederhana
              </p>
            </div>
          </div>

          {/* Quick Action Buttons & User Profile */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
            {/* Cut-Off Quick Button / Indicator */}
            {onOpenCutOffModal && (
              <button
                onClick={onOpenCutOffModal}
                id="header-cutoff-manager-btn"
                className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 ${
                  isCutOffActive
                    ? 'bg-amber-950/70 hover:bg-amber-900 border-amber-400 text-amber-200'
                    : 'bg-black/30 hover:bg-black/50 border-white/30 text-white'
                }`}
                title={
                  isCutOffActive
                    ? `Cut-Off Aktif: s/d ${activeDatabase?.cutOffDate}. Klik untuk kelola.`
                    : 'Atur Tanggal Cut-Off Data Pembukuan'
                }
              >
                <ShieldCheck className={`w-4 h-4 ${isCutOffActive ? 'text-amber-400' : 'text-slate-300'}`} />
                <span>{isCutOffActive ? `Cut-Off: ${activeDatabase?.cutOffDate}` : 'Cut-Off Data'}</span>
              </button>
            )}

            {/* Kelola Database Button */}
            <button
              onClick={onOpenDatabaseManager}
              id="header-database-manager-btn"
              className="flex items-center gap-1.5 px-3 py-2 bg-black/30 hover:bg-black/50 border border-white/30 hover:border-white/60 rounded-xl text-xs font-bold text-white transition-all cursor-pointer shadow-sm active:scale-95"
              title="Buka Menu Kelola Database"
            >
              <Database className="w-4 h-4 text-emerald-300" />
              <span>Kelola Database</span>
            </button>

            {/* Notification Bell Dropdown */}
            <NotificationPanel
              activeDatabase={activeDatabase}
              currentUserEmail={currentUser?.email}
              isDeveloper={isDevOrEditor}
              onOpenTransactionComment={(trxId) => {
                if (onOpenTransactionComment) onOpenTransactionComment(trxId);
              }}
              onOpenReportComment={(repType) => {
                if (onOpenReportComment) onOpenReportComment(repType);
              }}
            />

            {/* Subscription & Voucher Status Button for Users */}
            <button
              onClick={onOpenUserBilling}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-black/30 hover:bg-black/50 border border-white/30 rounded-xl text-xs font-semibold text-white transition-all cursor-pointer"
              title="Klik untuk lihat status langganan atau klaim voucher"
            >
              <Ticket className="w-4 h-4 text-amber-300" />
              <div className="text-left">
                <span className="text-[9px] text-amber-200 block font-bold leading-none uppercase">
                  {isDevOrEditor ? 'Tukar Voucher' : 'Langganan & Voucher'}
                </span>
                <span className="text-[11px] font-extrabold text-white leading-tight block">
                  {isDevOrEditor
                    ? 'Pengembang'
                    : userSub?.activeUntil
                    ? `s/d ${new Date(userSub.activeUntil).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`
                    : 'Klaim Voucher'}
                </span>
              </div>
            </button>

            {/* Exclusive Developer & Editor Menu Buttons */}
            {isDevOrEditor && (
              <>
                {onOpenDeveloperDashboard && (
                  <button
                    onClick={onOpenDeveloperDashboard}
                    className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-600 hover:to-indigo-700 text-white text-xs font-black rounded-xl transition-all shadow-md active:scale-95 cursor-pointer border border-blue-400/50"
                    title="Khusus Pengembang: Dasbor Semua Database Pengguna"
                  >
                    <Crown className="w-4 h-4 text-amber-300" />
                    <span>Dasbor DB Dev</span>
                  </button>
                )}

                <button
                  onClick={onOpenSubscriptionManager}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-black rounded-xl transition-all shadow-md active:scale-95 cursor-pointer border border-amber-300/40"
                  title="Khusus Pengembang & Editor: Kelola Voucher & Tagihan Langganan"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-200" />
                  <span>Kelola Tagihan & Voucher</span>
                </button>
              </>
            )}

            {/* User Profile Badge & Logout Button */}
            {currentUser && (
              <div className="flex items-center gap-2 pl-2 border-l border-red-500/50 ml-1">
                <div className="flex items-center gap-2 px-2.5 py-1 bg-black/20 rounded-lg border border-white/20">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || 'User'}
                      className="w-6 h-6 rounded-full border border-white/40 shrink-0"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-red-900 flex items-center justify-center text-[10px] font-bold border border-white/30 shrink-0">
                      <UserIcon className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                  <div className="text-left hidden sm:block">
                    <span className="text-[11px] font-bold block leading-none text-white truncate max-w-[120px]">
                      {currentUser.displayName || 'User Google'}
                    </span>
                    <span className="text-[9px] text-red-200 block truncate max-w-[120px]">
                      {currentUser.email}
                    </span>
                  </div>
                </div>

                <button
                  onClick={onLogout}
                  title="Keluar / Logout"
                  className="p-2 bg-red-950 hover:bg-black text-red-200 hover:text-white rounded-lg transition-all border border-red-400/40 cursor-pointer"
                  id="btn-user-logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};


