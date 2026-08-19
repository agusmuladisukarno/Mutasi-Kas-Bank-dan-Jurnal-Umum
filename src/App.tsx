import React, { useState, useEffect } from 'react';
import { Account, Transaction, TransactionType, DatabaseMeta } from './types';
import {
  loadAccounts,
  saveAccounts,
  loadTransactions,
  saveTransactions,
  resetToDefaultData,
  loadDatabases,
  getVisibleDatabases,
  getActiveDatabaseMeta,
  setActiveDatabaseId,
  setCurrentUserAuth,
  clearCurrentUserAuth,
  sanitizeAccountCode,
} from './utils/storage';
import {
  syncDataToCloud,
  subscribeCloudDatabases,
  subscribeCloudDatabaseData,
} from './utils/firestoreSync';

import { auth, onAuthStateChanged, signOut, User } from './lib/firebase';
import { LoginScreen } from './components/LoginScreen';
import { Header } from './components/Header';
import { Navigation, ActiveTab } from './components/Navigation';
import { DashboardView } from './components/DashboardView';
import { COAManager } from './components/COAManager';
import { TransactionList } from './components/TransactionList';
import { TransactionFormModal } from './components/TransactionFormModal';
import { JournalModal } from './components/JournalModal';
import { DatabaseManagerModal } from './components/DatabaseManagerModal';
import { CutOffManagerModal } from './components/CutOffManagerModal';
import { ReportsContainer, ReportSubTab } from './components/reports/ReportsContainer';
import { TransactionCommentsModal } from './components/TransactionCommentsModal';
import { NotificationToastContainer } from './components/NotificationToastContainer';
import { syncOpeningBalanceTransaction } from './utils/accounting';
import { CheckCircle2, Cloud } from 'lucide-react';

import { SubscriptionManagerModal } from './components/SubscriptionManagerModal';
import { UserBillingModal } from './components/UserBillingModal';
import { DeveloperDashboardModal } from './components/DeveloperDashboardModal';
import { SubscriptionLockGuard } from './components/SubscriptionLockGuard';
import {
  subscribeCloudBillingData,
  isUserSubscriptionActive,
  getUserSubscription,
  isDeveloperOrEditor,
} from './utils/billingStorage';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [databases, setDatabases] = useState<DatabaseMeta[]>([]);
  const [activeDatabase, setActiveDatabase] = useState<DatabaseMeta | undefined>(undefined);
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);
  const [isCutOffModalOpen, setIsCutOffModalOpen] = useState(false);

  // Billing & Subscription Modals State
  const [isSubManagerOpen, setIsSubManagerOpen] = useState(false);
  const [isUserBillingOpen, setIsUserBillingOpen] = useState(false);
  const [isDevDashboardOpen, setIsDevDashboardOpen] = useState(false);
  const [billingRefreshTrigger, setBillingRefreshTrigger] = useState(0);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [reportSubTab, setReportSubTab] = useState<ReportSubTab>('buku-besar');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formInitialType, setFormInitialType] = useState<TransactionType>('KAS_MASUK');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const [journalModalTransaction, setJournalModalTransaction] = useState<Transaction | null>(null);
  const [activeCommentTransaction, setActiveCommentTransaction] = useState<Transaction | null>(null);

  // Notification Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleOpenTransactionComment = (transactionId: string) => {
    let target = transactions.find((t) => t.id === transactionId);
    if (!target && activeDatabase) {
      const all = loadTransactions(activeDatabase.id);
      target = all.find((t) => t.id === transactionId);
    }
    if (target) {
      setActiveCommentTransaction(target);
    } else {
      showToast('Transaksi terkait tidak ditemukan atau telah dihapus.');
    }
  };

  const handleOpenReportComment = (reportType: string) => {
    setActiveTab('reports');
    if (
      reportType === 'neraca' ||
      reportType === 'laba-rugi' ||
      reportType === 'trial-balance' ||
      reportType === 'buku-besar' ||
      reportType === 'perubahan-modal' ||
      reportType === 'daftar-coa'
    ) {
      setReportSubTab(reportType as ReportSubTab);
    }
  };

  // Subscribe to Cloud Billing Firestore Data
  useEffect(() => {
    const unsubscribeBilling = subscribeCloudBillingData(() => {
      setBillingRefreshTrigger((prev) => prev + 1);
    });
    return () => unsubscribeBilling();
  }, []);

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        setCurrentUserAuth(user.email, user.displayName, user.uid);
        setIsDbModalOpen(true);
        refreshActiveData();
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      clearCurrentUserAuth();
      setCurrentUser(null);
      refreshActiveData();
      showToast('Berhasil keluar dari akun Google.');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const refreshActiveData = () => {
    const dbs = getVisibleDatabases();
    const activeMeta = getActiveDatabaseMeta();
    setDatabases(dbs);
    setActiveDatabase(activeMeta);

    if (activeMeta) {
      const loadedAccs = loadAccounts(activeMeta.id);
      const loadedTrxs = loadTransactions(activeMeta.id);
      setAccounts(loadedAccs);
      setTransactions(loadedTrxs);
    } else {
      setAccounts([]);
      setTransactions([]);
    }

    if (dbs.length === 0) {
      setIsDbModalOpen(true);
    }
  };

  // Subscribe to Cloud Databases list
  useEffect(() => {
    refreshActiveData();
    const unsubscribeDbs = subscribeCloudDatabases((cloudDbs) => {
      setDatabases(cloudDbs);
      const currentActiveMeta = getActiveDatabaseMeta();
      const currentActiveId = currentActiveMeta?.id || '';
      const found = cloudDbs.find((d) => d.id === currentActiveId) || cloudDbs[0];
      if (found) {
        setActiveDatabase(found);
        setActiveDatabaseId(found.id);
      } else {
        setActiveDatabase(undefined);
      }

      if (cloudDbs.length === 0) {
        setIsDbModalOpen(true);
      }
    });

    return () => unsubscribeDbs();
  }, [currentUser]);

  // Subscribe to Cloud Data for active database
  useEffect(() => {
    const activeId = activeDatabase?.id || getActiveDatabaseMeta()?.id;
    if (!activeId) return;

    const unsubscribeData = subscribeCloudDatabaseData(activeId, (accs, trxs) => {
      setAccounts(accs);
      setTransactions(trxs);
    });

    return () => unsubscribeData();
  }, [activeDatabase?.id]);

  const handleSelectDatabase = (db: DatabaseMeta) => {
    setActiveDatabaseId(db.id);
    refreshActiveData();
    showToast(`Berhasil berpindah ke Database: '${db.name}'`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Helper to persist locally and sync to Firebase Cloud Firestore
  const saveAndSyncState = (updatedAccs: Account[], updatedTrxs: Transaction[], targetDbId?: string) => {
    const dbId = targetDbId || activeDatabase?.id || getActiveDatabaseMeta().id;
    saveAccounts(updatedAccs, dbId);
    saveTransactions(updatedTrxs, dbId);
    syncDataToCloud(dbId, updatedAccs, updatedTrxs);
  };

  // COA Handlers
  const handleAddAccount = (newAccData: Omit<Account, 'id'>) => {
    const newAcc: Account = {
      ...newAccData,
      id: `acc-${Date.now()}`,
    };
    const allAccs = [...accounts, newAcc];
    const { updatedAccounts, updatedTransactions } = syncOpeningBalanceTransaction(
      newAcc,
      newAccData.initialBalance,
      allAccs,
      transactions
    );
    setAccounts(updatedAccounts);
    setTransactions(updatedTransactions);
    saveAndSyncState(updatedAccounts, updatedTransactions);
    showToast(`Akun '${newAcc.code} - ${newAcc.name}' berhasil ditambahkan.`);
  };

  const handleUpdateAccount = (updatedAcc: Account) => {
    const allAccs = accounts.map((a) => (a.id === updatedAcc.id ? updatedAcc : a));
    const { updatedAccounts, updatedTransactions } = syncOpeningBalanceTransaction(
      updatedAcc,
      updatedAcc.initialBalance,
      allAccs,
      transactions
    );
    setAccounts(updatedAccounts);
    setTransactions(updatedTransactions);
    saveAndSyncState(updatedAccounts, updatedTransactions);
    showToast(`Akun '${updatedAcc.code} - ${updatedAcc.name}' berhasil diperbarui.`);
  };

  const handleDeleteAccount = (accId: string) => {
    const acc = accounts.find((a) => a.id === accId);
    if (!acc) return;

    const hasTransactions = transactions.some(
      (trx) =>
        trx.mainAccountId === accId ||
        trx.fromAccountId === accId ||
        trx.toAccountId === accId ||
        trx.adminFeeAccountId === accId ||
        trx.allocations?.some((alloc) => alloc.accountId === accId) ||
        trx.journalLines?.some((line) => line.accountId === accId)
    );

    if (hasTransactions) {
      showToast(`Gagal! Akun '${acc.code} - ${acc.name}' tidak dapat dihapus karena sudah ada transaksi. Gunakan opsi Nonaktifkan.`);
      return;
    }

    const updatedAccs = accounts.filter((a) => a.id !== accId);
    const updatedTrxs = transactions.filter((t) => t.id !== `trx-sa-${accId}`);
    setAccounts(updatedAccs);
    setTransactions(updatedTrxs);
    saveAndSyncState(updatedAccs, updatedTrxs);
    showToast(`Akun '${acc.code} - ${acc.name}' berhasil dihapus.`);
  };

  const handleImportAccounts = (
    importedAccounts: Account[],
    mode: 'MERGE_UPDATE' | 'MERGE_SKIP' | 'REPLACE_ALL'
  ) => {
    let finalAccounts: Account[] = [];

    if (mode === 'REPLACE_ALL') {
      finalAccounts = importedAccounts;
    } else if (mode === 'MERGE_SKIP') {
      const existingCodeSet = new Set(accounts.map((a) => sanitizeAccountCode(a.code).toLowerCase()));
      const newItems = importedAccounts.filter(
        (a) => !existingCodeSet.has(sanitizeAccountCode(a.code).toLowerCase())
      );
      finalAccounts = [...accounts, ...newItems];
    } else {
      // MERGE_UPDATE (Default)
      const existingMap = new Map(accounts.map((a) => [sanitizeAccountCode(a.code).toLowerCase(), a]));
      importedAccounts.forEach((newAcc) => {
        const codeKey = sanitizeAccountCode(newAcc.code).toLowerCase();
        if (existingMap.has(codeKey)) {
          const prev = existingMap.get(codeKey)!;
          existingMap.set(codeKey, {
            ...prev,
            name: newAcc.name,
            parentCode: newAcc.parentCode ?? prev.parentCode,
            category: newAcc.category,
            subcategory: newAcc.subcategory ?? prev.subcategory,
            accountType: newAcc.accountType ?? prev.accountType,
            normalBalance: newAcc.normalBalance,
            isCashBank: newAcc.isCashBank,
            currency: newAcc.currency ?? prev.currency,
            isHeader: newAcc.isHeader ?? prev.isHeader,
            initialBalance: newAcc.initialBalance !== undefined ? newAcc.initialBalance : prev.initialBalance,
            description: newAcc.description ?? prev.description,
          });
        } else {
          existingMap.set(codeKey, newAcc);
        }
      });
      finalAccounts = Array.from(existingMap.values());
    }

    setAccounts(finalAccounts);
    saveAndSyncState(finalAccounts, transactions);
    showToast(`Berhasil mengimpor ${importedAccounts.length} akun ke dalam Chart of Accounts.`);
  };

  // Transaction Handlers
  const handleOpenTransactionForm = (type: TransactionType) => {
    setEditingTransaction(null);
    setFormInitialType(type);
    setIsFormOpen(true);
  };

  const handleEditTransactionClick = (trx: Transaction) => {
    setEditingTransaction(trx);
    setFormInitialType(trx.type);
    setIsFormOpen(true);
  };

  const handleSaveTransaction = (
    trxData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>,
    editId?: string
  ) => {
    const now = new Date().toISOString();

    if (editId) {
      const updated = transactions.map((t) => {
        if (t.id === editId) {
          return {
            ...t,
            ...trxData,
            updatedAt: now,
          };
        }
        return t;
      });
      setTransactions(updated);
      saveAndSyncState(accounts, updated);
      showToast(`Transaksi '${trxData.transactionNo}' berhasil diperbarui & diposting ulang.`);
    } else {
      const newTrx: Transaction = {
        ...trxData,
        id: `trx-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      const updated = [newTrx, ...transactions];
      setTransactions(updated);
      saveAndSyncState(accounts, updated);
      showToast(`Transaksi '${newTrx.transactionNo}' berhasil diposting ke jurnal.`);
    }
  };

  const handleDeleteTransaction = (trxId: string) => {
    const trx = transactions.find((t) => t.id === trxId);
    const updated = transactions.filter((t) => t.id !== trxId);
    setTransactions(updated);
    saveAndSyncState(accounts, updated);
    showToast(`Transaksi '${trx?.transactionNo || trxId}' berhasil dihapus.`);
  };

  const handleToggleTransactionComments = (trxId: string, disabled: boolean) => {
    const now = new Date().toISOString();
    const updated = transactions.map((t) => {
      if (t.id === trxId) {
        return {
          ...t,
          commentsDisabled: disabled,
          commentsDisabledBy: disabled ? (currentUser?.email || 'Administrator') : undefined,
          commentsDisabledAt: disabled ? now : undefined,
          updatedAt: now,
        };
      }
      return t;
    });
    setTransactions(updated);
    saveAndSyncState(accounts, updated);
    showToast(
      disabled
        ? `Komentar untuk transaksi berhasil dinonaktifkan oleh Administrator.`
        : `Komentar untuk transaksi berhasil diaktifkan kembali.`
    );
  };

  const handleResetData = () => {
    if (
      window.confirm(
        'Apakah Anda yakin ingin mereset seluruh data kembali ke sample data awal?'
      )
    ) {
      const { accounts: defAccs, transactions: defTrxs } = resetToDefaultData();
      setAccounts(defAccs);
      setTransactions(defTrxs);
      saveAndSyncState(defAccs, defTrxs);
      showToast('Seluruh data berhasil direset ke sample awal.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white p-4">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm text-slate-300 font-semibold animate-pulse">
          Memuat Autentikasi Google...
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={refreshActiveData} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans flex flex-col selection:bg-red-600 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-blue-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-blue-400/40 text-xs font-semibold animate-in fade-in slide-in-from-bottom duration-200">
          <CheckCircle2 className="w-5 h-5 text-blue-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <Header
        currentUser={currentUser}
        onLogout={handleLogout}
        activeDatabase={activeDatabase}
        onOpenDatabaseManager={() => setIsDbModalOpen(true)}
        onOpenCutOffModal={() => setIsCutOffModalOpen(true)}
        onOpenTransactionForm={handleOpenTransactionForm}
        onQuickNav={(tab) => setActiveTab(tab as ActiveTab)}
        onOpenSubscriptionManager={() => setIsSubManagerOpen(true)}
        onOpenUserBilling={() => setIsUserBillingOpen(true)}
        onOpenDeveloperDashboard={() => setIsDevDashboardOpen(true)}
        onOpenTransactionComment={handleOpenTransactionComment}
        onOpenReportComment={handleOpenReportComment}
      />

      {/* Navigation Bar */}
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            accounts={accounts}
            transactions={transactions}
            activeDatabase={activeDatabase}
            allDatabases={databases}
            onOpenDatabaseManager={() => setIsDbModalOpen(true)}
            onSelectDatabase={handleSelectDatabase}
            onOpenForm={handleOpenTransactionForm}
            onNavigateTab={(tab, subTab) => {
              setActiveTab(tab);
              if (subTab) {
                setReportSubTab(subTab as ReportSubTab);
              }
            }}
            onViewJournal={(trx) => setJournalModalTransaction(trx)}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionList
            transactions={transactions}
            accounts={accounts}
            filterType="ALL"
            onOpenAddModal={handleOpenTransactionForm}
            onEditTransaction={handleEditTransactionClick}
            onDeleteTransaction={handleDeleteTransaction}
            onViewJournal={(trx) => setJournalModalTransaction(trx)}
            currentUserEmail={currentUser?.email || undefined}
            currentUserName={currentUser?.displayName || undefined}
            databaseId={activeDatabase?.id}
            databaseMeta={activeDatabase}
            onToggleDisableComments={handleToggleTransactionComments}
            onOpenCutOffModal={() => setIsCutOffModalOpen(true)}
          />
        )}

        {activeTab === 'kas-masuk' && (
          <TransactionList
            transactions={transactions}
            accounts={accounts}
            filterType="KAS_MASUK"
            onOpenAddModal={handleOpenTransactionForm}
            onEditTransaction={handleEditTransactionClick}
            onDeleteTransaction={handleDeleteTransaction}
            onViewJournal={(trx) => setJournalModalTransaction(trx)}
            currentUserEmail={currentUser?.email || undefined}
            currentUserName={currentUser?.displayName || undefined}
            databaseId={activeDatabase?.id}
            databaseMeta={activeDatabase}
            onToggleDisableComments={handleToggleTransactionComments}
            onOpenCutOffModal={() => setIsCutOffModalOpen(true)}
          />
        )}

        {activeTab === 'kas-keluar' && (
          <TransactionList
            transactions={transactions}
            accounts={accounts}
            filterType="KAS_KELUAR"
            onOpenAddModal={handleOpenTransactionForm}
            onEditTransaction={handleEditTransactionClick}
            onDeleteTransaction={handleDeleteTransaction}
            onViewJournal={(trx) => setJournalModalTransaction(trx)}
            currentUserEmail={currentUser?.email || undefined}
            currentUserName={currentUser?.displayName || undefined}
            databaseId={activeDatabase?.id}
            databaseMeta={activeDatabase}
            onToggleDisableComments={handleToggleTransactionComments}
            onOpenCutOffModal={() => setIsCutOffModalOpen(true)}
          />
        )}

        {activeTab === 'transfer' && (
          <TransactionList
            transactions={transactions}
            accounts={accounts}
            filterType="TRANSFER"
            onOpenAddModal={handleOpenTransactionForm}
            onEditTransaction={handleEditTransactionClick}
            onDeleteTransaction={handleDeleteTransaction}
            onViewJournal={(trx) => setJournalModalTransaction(trx)}
            currentUserEmail={currentUser?.email || undefined}
            currentUserName={currentUser?.displayName || undefined}
            databaseId={activeDatabase?.id}
            databaseMeta={activeDatabase}
            onToggleDisableComments={handleToggleTransactionComments}
            onOpenCutOffModal={() => setIsCutOffModalOpen(true)}
          />
        )}

        {activeTab === 'jurnal-umum' && (
          <TransactionList
            transactions={transactions}
            accounts={accounts}
            filterType="JURNAL_UMUM"
            onOpenAddModal={handleOpenTransactionForm}
            onEditTransaction={handleEditTransactionClick}
            onDeleteTransaction={handleDeleteTransaction}
            onViewJournal={(trx) => setJournalModalTransaction(trx)}
            currentUserEmail={currentUser?.email || undefined}
            currentUserName={currentUser?.displayName || undefined}
            databaseId={activeDatabase?.id}
            databaseMeta={activeDatabase}
            onToggleDisableComments={handleToggleTransactionComments}
            onOpenCutOffModal={() => setIsCutOffModalOpen(true)}
          />
        )}

        {activeTab === 'coa' && (
          <COAManager
            accounts={accounts}
            transactions={transactions}
            onAddAccount={handleAddAccount}
            onUpdateAccount={handleUpdateAccount}
            onDeleteAccount={handleDeleteAccount}
            onImportAccounts={handleImportAccounts}
            currentUserEmail={currentUser?.email || undefined}
            databaseMeta={activeDatabase}
            onNavigateTab={(tab, subTab) => {
              setActiveTab(tab as any);
              if (subTab) {
                setReportSubTab(subTab as ReportSubTab);
              }
            }}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsContainer
            accounts={accounts}
            transactions={transactions}
            companyName={activeDatabase?.companyName || activeDatabase?.name || 'Perusahaan Saya'}
            selectedReportSubTab={reportSubTab}
            onReportSubTabChange={(tab) => setReportSubTab(tab)}
            currentUserEmail={currentUser?.email || undefined}
            currentUserName={currentUser?.displayName || undefined}
            databaseId={activeDatabase?.id}
          />
        )}
      </main>

      {/* Transaction Form Modal (Create or Edit) */}
      <TransactionFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSaveTransaction}
        accounts={accounts}
        initialType={formInitialType}
        editingTransaction={editingTransaction}
        databaseMeta={activeDatabase}
      />

      {/* Journal View Modal */}
      <JournalModal
        transaction={journalModalTransaction}
        onClose={() => setJournalModalTransaction(null)}
        accounts={accounts}
      />

      {/* Multi-Database Manager Modal */}
      <DatabaseManagerModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
        onDatabaseSwitched={(newDbMeta) => {
          handleSelectDatabase(newDbMeta);
        }}
        allDatabases={databases}
      />

      {/* Cut-Off Date Manager Modal */}
      <CutOffManagerModal
        isOpen={isCutOffModalOpen}
        onClose={() => setIsCutOffModalOpen(false)}
        databaseMeta={activeDatabase}
        transactions={transactions}
        currentUserEmail={currentUser?.email || undefined}
        currentUserName={currentUser?.displayName || undefined}
        onCutOffUpdated={(updatedDb) => {
          refreshActiveData();
          setActiveDatabase(updatedDb);
        }}
        onOpenReportAtCutOff={(cutOffDate) => {
          setActiveTab('reports');
          setReportSubTab('neraca');
        }}
      />

      {/* Developer Dashboard Modal (Exclusive Developer Access) */}
      <DeveloperDashboardModal
        isOpen={isDevDashboardOpen}
        onClose={() => setIsDevDashboardOpen(false)}
        currentUser={currentUser}
        activeDatabaseId={activeDatabase?.id}
        onSelectDatabase={(newDbMeta) => {
          handleSelectDatabase(newDbMeta);
        }}
      />

      {/* Subscription Manager Modal (Exclusive Developer & Editors) */}
      <SubscriptionManagerModal
        isOpen={isSubManagerOpen}
        onClose={() => setIsSubManagerOpen(false)}
        currentUserEmail={currentUser?.email || undefined}
        onRefreshData={() => setBillingRefreshTrigger((prev) => prev + 1)}
      />

      {/* User Billing & Voucher Claim Modal */}
      <UserBillingModal
        isOpen={isUserBillingOpen}
        onClose={() => setIsUserBillingOpen(false)}
        currentUserEmail={currentUser?.email || undefined}
        currentUserName={currentUser?.displayName || undefined}
        onSubscriptionUpdated={() => setBillingRefreshTrigger((prev) => prev + 1)}
      />

      {/* Subscription Expiry Lock Guard for standard users */}
      {currentUser?.email &&
        !isUserSubscriptionActive(currentUser.email) &&
        !isDeveloperOrEditor(currentUser.email) && (
          <SubscriptionLockGuard
            userEmail={currentUser.email}
            userName={currentUser.displayName || undefined}
            activeUntil={
              getUserSubscription(
                currentUser.email,
                currentUser.displayName || undefined
              ).activeUntil
            }
            onUnlocked={() => setBillingRefreshTrigger((prev) => prev + 1)}
          />
        )}

      {/* Floating Comment & Reply Pop-up Notifications Container */}
      <NotificationToastContainer
        onOpenTransactionComment={handleOpenTransactionComment}
        onOpenReportComment={handleOpenReportComment}
      />

      {/* Transaction Comments Modal for Direct Notification Clicks */}
      {activeCommentTransaction && (
        <TransactionCommentsModal
          transaction={activeCommentTransaction}
          accounts={accounts}
          onClose={() => setActiveCommentTransaction(null)}
          currentUserEmail={currentUser?.email || undefined}
          currentUserName={currentUser?.displayName || undefined}
          databaseId={activeDatabase?.id}
          databaseMeta={activeDatabase}
        />
      )}

      {/* Footer */}
      <footer className="bg-blue-950 border-t border-blue-900 py-6 mt-12 text-center text-xs text-blue-200">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center gap-2">
          <span>
            Blabara Rajju Lestari PT. (WA. +6289650770052)
          </span>
        </div>
      </footer>
    </div>
  );
}
