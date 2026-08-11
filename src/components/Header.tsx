import React from 'react';
import {
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  BookOpen,
  RotateCcw,
  Building2,
  Database,
  ChevronDown,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { TransactionType, DatabaseMeta } from '../types';
import { isDeveloperOrEditor, getUserSubscription } from '../utils/billingStorage';

interface HeaderProps {
  currentUser?: User | null;
  onLogout?: () => void;
  activeDatabase?: DatabaseMeta;
  onOpenDatabaseManager: () => void;
  onOpenTransactionForm: (type: TransactionType) => void;
  onResetData: () => void;
  onQuickNav: (tab: string) => void;
  onOpenSubscriptionManager: () => void;
  onOpenUserBilling: () => void;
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
}) => {
  const isDevOrEditor = isDeveloperOrEditor(currentUser?.email);
  const userSub = currentUser?.email ? getUserSubscription(currentUser.email, currentUser.displayName || undefined) : null;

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

            {/* Database Switcher Button */}
            <button
              onClick={onOpenDatabaseManager}
              className="flex items-center gap-2 px-3 py-1.5 bg-blue-900 hover:bg-blue-950 border border-blue-400/50 rounded-xl text-xs transition-all shadow-sm cursor-pointer ml-auto lg:ml-3 text-white"
              title="Klik untuk ganti atau kelola database"
            >
              <Database className="w-4 h-4 text-blue-300 shrink-0" />
              <div className="text-left">
                <span className="text-[9px] text-blue-200 block uppercase font-bold leading-none">
                  DATABASE ACTIVE
                </span>
                <span className="font-bold text-white text-xs block leading-tight truncate max-w-[150px]">
                  {activeDatabase?.name || 'Database Utama'}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-blue-200 shrink-0" />
            </button>
          </div>

          {/* Quick Action Buttons & User Profile */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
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

            {/* Exclusive Developer & Editor Menu Button */}
            {isDevOrEditor && (
              <button
                onClick={onOpenSubscriptionManager}
                className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-black rounded-xl transition-all shadow-md active:scale-95 cursor-pointer border border-amber-300/40"
                title="Khusus Pengembang & Editor: Kelola Voucher & Tagihan Langganan"
              >
                <ShieldCheck className="w-4 h-4 text-amber-200" />
                <span>Kelola Tagihan & Voucher</span>
              </button>
            )}

            <button
              onClick={() => onOpenTransactionForm('KAS_MASUK')}
              className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
              id="btn-quick-kas-masuk"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Kas Masuk</span>
            </button>

            <button
              onClick={() => onOpenTransactionForm('KAS_KELUAR')}
              className="flex items-center gap-1.5 px-3 py-2 bg-red-900 hover:bg-red-950 border border-red-400/40 text-white text-xs font-semibold rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
              id="btn-quick-kas-keluar"
            >
              <MinusCircle className="w-4 h-4" />
              <span>Kas Keluar</span>
            </button>

            <button
              onClick={() => onOpenTransactionForm('TRANSFER')}
              className="flex items-center gap-1.5 px-3 py-2 bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
              id="btn-quick-transfer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Transfer</span>
            </button>

            <button
              onClick={() => onOpenTransactionForm('JURNAL_UMUM')}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
              id="btn-quick-jurnal"
            >
              <BookOpen className="w-4 h-4" />
              <span>Jurnal Umum</span>
            </button>

            <button
              onClick={onResetData}
              title="Reset ke Sample Data"
              className="p-2 text-white hover:bg-red-800 rounded-lg transition-colors border border-red-500/50 cursor-pointer"
              id="btn-reset-data"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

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


