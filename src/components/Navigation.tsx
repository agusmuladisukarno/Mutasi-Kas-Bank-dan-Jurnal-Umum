import React from 'react';
import {
  LayoutDashboard,
  ReceiptText,
  PlusCircle,
  MinusCircle,
  ArrowLeftRight,
  BookMarked,
  FolderTree,
  FileSpreadsheet,
} from 'lucide-react';

export type ActiveTab =
  | 'dashboard'
  | 'transactions'
  | 'kas-masuk'
  | 'kas-keluar'
  | 'transfer'
  | 'jurnal-umum'
  | 'coa'
  | 'reports';

interface NavigationProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  unreadCount?: number;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'coa', label: 'Daftar Akun (COA)', icon: FolderTree },
    { id: 'kas-masuk', label: 'Kas Masuk', icon: PlusCircle },
    { id: 'kas-keluar', label: 'Kas Keluar', icon: MinusCircle },
    { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
    { id: 'jurnal-umum', label: 'Jurnal Umum', icon: BookMarked },
    { id: 'transactions', label: 'Semua Transaksi', icon: ReceiptText },
    { id: 'reports', label: 'Laporan Keuangan', icon: FileSpreadsheet },
  ];

  return (
    <nav className="bg-blue-900 border-b border-blue-950 sticky top-[69px] z-20 shadow-md">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-4 sm:flex sm:flex-wrap sm:items-center gap-2 py-2.5 sm:py-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                id={`tab-${tab.id}`}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 p-1.5 sm:px-3.5 sm:py-2 aspect-square sm:aspect-auto rounded-xl sm:rounded-lg text-center sm:text-left transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-red-600 text-white shadow-md shadow-red-950/40 font-bold ring-2 ring-red-400/80 scale-[1.02] sm:scale-100'
                    : 'bg-blue-950/40 sm:bg-transparent text-blue-100 hover:text-white hover:bg-blue-800/80 border border-blue-800/40 sm:border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 sm:w-4 sm:h-4 shrink-0 ${isActive ? 'text-white' : 'text-blue-200'}`} />
                <span className="text-[10px] sm:text-xs font-semibold leading-tight line-clamp-2 px-0.5 sm:px-0">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
