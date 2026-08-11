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
    { id: 'transactions', label: 'Semua Transaksi', icon: ReceiptText },
    { id: 'kas-masuk', label: 'Kas Masuk', icon: PlusCircle },
    { id: 'kas-keluar', label: 'Kas Keluar', icon: MinusCircle },
    { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
    { id: 'jurnal-umum', label: 'Jurnal Umum', icon: BookMarked },
    { id: 'coa', label: 'Daftar Akun (COA)', icon: FolderTree },
    { id: 'reports', label: 'Laporan Keuangan', icon: FileSpreadsheet },
  ];

  return (
    <nav className="bg-blue-900 border-b border-blue-950 sticky top-[69px] z-20 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex overflow-x-auto no-scrollbar py-2 gap-1.5 scrollbar-thin scrollbar-thumb-blue-800">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                id={`tab-${tab.id}`}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-red-600 text-white shadow-sm shadow-red-950/40 font-bold ring-1 ring-red-400'
                    : 'text-blue-100 hover:text-white hover:bg-blue-800/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-blue-200'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
