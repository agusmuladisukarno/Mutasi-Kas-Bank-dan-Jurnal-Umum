import { Account, Transaction, DatabaseMeta, DatabaseBackupPayload } from '../types';
import { INITIAL_ACCOUNTS, INITIAL_TRANSACTIONS } from '../data/initialData';

export const DEVELOPER_EMAIL = 'srimuladi.agus@gmail.com';
const STORAGE_KEY_DATABASES = 'keuangan_app_databases_v2';
const STORAGE_KEY_ACTIVE_DB_ID = 'keuangan_app_active_db_id_v2';
const STORAGE_KEY_USER_OWNER_ID = 'keuangan_app_user_owner_id_v2';
const STORAGE_KEY_DEV_MODE = 'keuangan_app_developer_mode_v1';
const OLD_STORAGE_KEY_ACCOUNTS = 'keuangan_app_accounts_v1';
const OLD_STORAGE_KEY_TRANSACTIONS = 'keuangan_app_transactions_v1';

const DEFAULT_DB_ID = 'db-default';

const DEFAULT_DB_META: DatabaseMeta = {
  id: DEFAULT_DB_ID,
  name: 'Database Utama',
  companyName: 'PT Utama Nusantara',
  description: 'Database pembukuan utama perusahaan (Sampel Pengembang)',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  isDefault: true,
  ownerId: 'developer',
  ownerName: 'Pengembang System',
};

// Owner identity helper
export function getUserOwnerId(): string {
  const userEmail = localStorage.getItem('keuangan_app_user_email');
  if (userEmail) {
    return userEmail;
  }
  let id = localStorage.getItem(STORAGE_KEY_USER_OWNER_ID);
  if (!id) {
    id = 'user_' + Math.random().toString(36).substring(2, 8);
    localStorage.setItem(STORAGE_KEY_USER_OWNER_ID, id);
  }
  return id;
}

export function setCurrentUserAuth(email: string | null, displayName: string | null, uid: string): void {
  if (email) {
    localStorage.setItem('keuangan_app_user_email', email);
    localStorage.setItem(STORAGE_KEY_USER_OWNER_ID, email);
  } else if (uid) {
    localStorage.setItem(STORAGE_KEY_USER_OWNER_ID, uid);
  }
  if (displayName) {
    localStorage.setItem('keuangan_app_user_name', displayName);
  }
}

export function getCurrentUserName(): string {
  return localStorage.getItem('keuangan_app_user_name') || '';
}

export function getCurrentUserEmail(): string {
  return localStorage.getItem('keuangan_app_user_email') || '';
}

export function clearCurrentUserAuth(): void {
  localStorage.removeItem('keuangan_app_user_email');
  localStorage.removeItem('keuangan_app_user_name');
  localStorage.removeItem(STORAGE_KEY_USER_OWNER_ID);
  localStorage.removeItem(STORAGE_KEY_DEV_MODE);
}

export function isDeveloperModeActive(): boolean {
  const flag = localStorage.getItem(STORAGE_KEY_DEV_MODE);
  return flag === 'true';
}

export function setDeveloperModeActive(active: boolean): void {
  localStorage.setItem(STORAGE_KEY_DEV_MODE, active ? 'true' : 'false');
}

// Key helper for DB specific storage
function getDbAccountKey(dbId: string): string {
  return `keuangan_app_accounts_${dbId}`;
}

function getDbTransactionKey(dbId: string): string {
  return `keuangan_app_transactions_${dbId}`;
}

// Ensure default databases list exists and migrate v1 data if applicable
export function loadDatabases(): DatabaseMeta[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DATABASES);
    if (!raw) {
      // Migrate or initialize
      const initialDbs = [DEFAULT_DB_META];
      saveDatabases(initialDbs);

      // Check if old v1 storage exists, migrate to db-default
      const oldAccsRaw = localStorage.getItem(OLD_STORAGE_KEY_ACCOUNTS);
      const oldTrxsRaw = localStorage.getItem(OLD_STORAGE_KEY_TRANSACTIONS);

      if (oldAccsRaw) {
        localStorage.setItem(getDbAccountKey(DEFAULT_DB_ID), oldAccsRaw);
      } else {
        localStorage.setItem(getDbAccountKey(DEFAULT_DB_ID), JSON.stringify(INITIAL_ACCOUNTS));
      }

      if (oldTrxsRaw) {
        localStorage.setItem(getDbTransactionKey(DEFAULT_DB_ID), oldTrxsRaw);
      } else {
        localStorage.setItem(getDbTransactionKey(DEFAULT_DB_ID), JSON.stringify(INITIAL_TRANSACTIONS));
      }

      return initialDbs;
    }

    const dbs: DatabaseMeta[] = JSON.parse(raw);
    if (!Array.isArray(dbs) || dbs.length === 0) {
      saveDatabases([DEFAULT_DB_META]);
      return [DEFAULT_DB_META];
    }

    // Ensure all existing databases have an ownerId
    let updated = false;
    const sanitizedDbs = dbs.map((db) => {
      if (!db.ownerId) {
        updated = true;
        return { ...db, ownerId: 'developer', ownerName: 'Pengembang System' };
      }
      return db;
    });

    if (updated) {
      saveDatabases(sanitizedDbs);
    }

    return sanitizedDbs;
  } catch (err) {
    console.error('Failed to load databases list', err);
    return [DEFAULT_DB_META];
  }
}

/**
 * Returns databases visible to the current user.
 * - Developer Mode = sees ALL databases from all users.
 * - Normal User = sees ONLY databases created by this user.
 * - If a normal user has 0 databases, auto-creates a brand new clean database for them.
 */
export function getVisibleDatabases(): DatabaseMeta[] {
  const allDbs = loadDatabases();
  if (isDeveloperModeActive()) {
    return allDbs;
  }

  const currentUserId = getUserOwnerId();
  const currentUserEmail = getCurrentUserEmail();
  const currentUserName = getCurrentUserName();

  const userDbs = allDbs.filter(
    (db) => db.ownerId === currentUserId || (currentUserEmail && db.ownerId === currentUserEmail)
  );

  if (userDbs.length > 0) {
    return userDbs;
  }

  // Auto-initialize a brand new user database if none exists for this user
  const newUserDb = createDatabase({
    name: 'Database Pembukuan Utama',
    companyName: 'Perusahaan Saya',
    description: 'Database pembukuan milik akun Anda',
    ownerId: currentUserEmail || currentUserId,
    ownerName: currentUserName || currentUserEmail || 'Pengguna Utama',
  });

  return [newUserDb];
}

export function saveDatabases(dbs: DatabaseMeta[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_DATABASES, JSON.stringify(dbs));
  } catch (err) {
    console.error('Failed to save databases list', err);
  }
}

export function getActiveDatabaseId(): string {
  try {
    const activeId = localStorage.getItem(STORAGE_KEY_ACTIVE_DB_ID);
    const visibleDbs = getVisibleDatabases();
    if (activeId && visibleDbs.some((db) => db.id === activeId)) {
      return activeId;
    }
    const fallbackId = visibleDbs[0]?.id || DEFAULT_DB_ID;
    setActiveDatabaseId(fallbackId);
    return fallbackId;
  } catch (err) {
    return DEFAULT_DB_ID;
  }
}

export function setActiveDatabaseId(dbId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_DB_ID, dbId);
  } catch (err) {
    console.error('Failed to set active database ID', err);
  }
}

export function getActiveDatabaseMeta(): DatabaseMeta {
  const activeId = getActiveDatabaseId();
  const visibleDbs = getVisibleDatabases();
  return visibleDbs.find((db) => db.id === activeId) || visibleDbs[0] || DEFAULT_DB_META;
}

// Load accounts for specific DB ID (or active DB)
export function loadAccounts(dbId?: string): Account[] {
  const targetDbId = dbId || getActiveDatabaseId();
  const key = getDbAccountKey(targetDbId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      // If target DB has no accounts, seed defaults
      saveAccounts(INITIAL_ACCOUNTS, targetDbId);
      return INITIAL_ACCOUNTS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to load accounts for DB ${targetDbId}`, err);
    return INITIAL_ACCOUNTS;
  }
}

// Save accounts for specific DB ID (or active DB)
export function saveAccounts(accounts: Account[], dbId?: string): void {
  const targetDbId = dbId || getActiveDatabaseId();
  const key = getDbAccountKey(targetDbId);
  try {
    localStorage.setItem(key, JSON.stringify(accounts));
    touchDatabaseTimestamp(targetDbId);
  } catch (err) {
    console.error(`Failed to save accounts for DB ${targetDbId}`, err);
  }
}

// Load transactions for specific DB ID (or active DB)
export function loadTransactions(dbId?: string): Transaction[] {
  const targetDbId = dbId || getActiveDatabaseId();
  const key = getDbTransactionKey(targetDbId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      saveTransactions(INITIAL_TRANSACTIONS, targetDbId);
      return INITIAL_TRANSACTIONS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to load transactions for DB ${targetDbId}`, err);
    return INITIAL_TRANSACTIONS;
  }
}

// Save transactions for specific DB ID (or active DB)
export function saveTransactions(transactions: Transaction[], dbId?: string): void {
  const targetDbId = dbId || getActiveDatabaseId();
  const key = getDbTransactionKey(targetDbId);
  try {
    localStorage.setItem(key, JSON.stringify(transactions));
    touchDatabaseTimestamp(targetDbId);
  } catch (err) {
    console.error(`Failed to save transactions for DB ${targetDbId}`, err);
  }
}

function touchDatabaseTimestamp(dbId: string): void {
  const dbs = loadDatabases();
  const updated = dbs.map((db) => {
    if (db.id === dbId) {
      return { ...db, updatedAt: new Date().toISOString() };
    }
    return db;
  });
  saveDatabases(updated);
}

// Create new database
export function createDatabase(params: {
  name: string;
  companyName?: string;
  description?: string;
  copyCoaFromDbId?: string; // Option to clone accounts structure from another database
  includeSampleTransactions?: boolean;
  ownerId?: string;
  ownerName?: string;
}): DatabaseMeta {
  const now = new Date().toISOString();
  const newDbId = `db-${Date.now()}`;
  const currentUserEmail = getCurrentUserEmail();
  const currentUserName = getCurrentUserName();

  const ownerId =
    params.ownerId ||
    (isDeveloperModeActive() && !currentUserEmail
      ? 'developer'
      : currentUserEmail || getUserOwnerId());
  const ownerName =
    params.ownerName ||
    (ownerId === 'developer'
      ? 'Pengembang System'
      : currentUserName || currentUserEmail || 'Pengguna');

  const newMeta: DatabaseMeta = {
    id: newDbId,
    name: params.name.trim(),
    companyName: params.companyName?.trim() || params.name.trim(),
    description: params.description?.trim() || '',
    createdAt: now,
    updatedAt: now,
    ownerId,
    ownerName,
  };

  const dbs = loadDatabases();
  saveDatabases([...dbs, newMeta]);

  if (params.copyCoaFromDbId) {
    // Copy accounts from source DB, reset initial balances to 0 if clean
    const sourceAccounts = loadAccounts(params.copyCoaFromDbId);
    const cleanAccounts = sourceAccounts.map((acc) => ({
      ...acc,
      initialBalance: 0,
    }));
    saveAccounts(cleanAccounts, newDbId);
    saveTransactions([], newDbId);
  } else if (params.includeSampleTransactions) {
    saveAccounts(INITIAL_ACCOUNTS, newDbId);
    saveTransactions(INITIAL_TRANSACTIONS, newDbId);
  } else {
    // Fresh DB with standard COA and 0 initial balances / 0 transactions
    const cleanInitialAccounts = INITIAL_ACCOUNTS.map((acc) => ({
      ...acc,
      initialBalance: 0,
    }));
    saveAccounts(cleanInitialAccounts, newDbId);
    saveTransactions([], newDbId);
  }

  return newMeta;
}

// Update database metadata
export function updateDatabase(
  dbId: string,
  data: Partial<Pick<DatabaseMeta, 'name' | 'companyName' | 'description'>>
): DatabaseMeta | null {
  const dbs = loadDatabases();
  let updatedMeta: DatabaseMeta | null = null;

  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      updatedMeta = {
        ...db,
        ...data,
        updatedAt: new Date().toISOString(),
      };
      return updatedMeta;
    }
    return db;
  });

  if (updatedMeta) {
    saveDatabases(updatedDbs);
  }
  return updatedMeta;
}

// Delete database
export function deleteDatabase(dbId: string): boolean {
  const dbs = loadDatabases();
  if (dbs.length <= 1) {
    throw new Error('Tidak dapat menghapus database terakhir.');
  }

  const updatedDbs = dbs.filter((db) => db.id !== dbId);
  saveDatabases(updatedDbs);

  // Remove local items
  localStorage.removeItem(getDbAccountKey(dbId));
  localStorage.removeItem(getDbTransactionKey(dbId));

  // If deleted active DB, switch active DB
  const activeId = getActiveDatabaseId();
  if (activeId === dbId) {
    setActiveDatabaseId(updatedDbs[0].id);
  }

  return true;
}

// Export single Database Backup JSON
export function exportDatabaseBackup(dbId: string): DatabaseBackupPayload {
  const dbs = loadDatabases();
  const meta = dbs.find((db) => db.id === dbId) || DEFAULT_DB_META;
  const accounts = loadAccounts(dbId);
  const transactions = loadTransactions(dbId);

  return {
    meta,
    accounts,
    transactions,
    version: '2.0-multidb',
    exportedAt: new Date().toISOString(),
  };
}

// Import single Database Backup JSON
export function importDatabaseBackup(payload: DatabaseBackupPayload): DatabaseMeta {
  if (!payload || !payload.accounts || !payload.transactions) {
    throw new Error('Format file backup database tidak valid.');
  }

  const newDbId = `db-${Date.now()}`;
  const now = new Date().toISOString();
  const ownerId = isDeveloperModeActive() ? 'developer' : getUserOwnerId();
  const ownerName = ownerId === 'developer' ? 'Pengembang System' : 'Pengguna';

  const importedMeta: DatabaseMeta = {
    id: newDbId,
    name: payload.meta?.name ? `${payload.meta.name} (Hasil Impor)` : `Database Impor ${new Date().toLocaleDateString('id-ID')}`,
    companyName: payload.meta?.companyName || 'Perusahaan Impor',
    description: payload.meta?.description || 'Hasil impor dari file cadangan .json',
    createdAt: now,
    updatedAt: now,
    ownerId,
    ownerName,
  };

  const dbs = loadDatabases();
  saveDatabases([...dbs, importedMeta]);

  saveAccounts(payload.accounts, newDbId);
  saveTransactions(payload.transactions, newDbId);

  return importedMeta;
}

export function resetToDefaultData(dbId?: string): { accounts: Account[]; transactions: Transaction[] } {
  const targetDbId = dbId || getActiveDatabaseId();
  saveAccounts(INITIAL_ACCOUNTS, targetDbId);
  saveTransactions(INITIAL_TRANSACTIONS, targetDbId);
  return {
    accounts: INITIAL_ACCOUNTS,
    transactions: INITIAL_TRANSACTIONS,
  };
}

export function clearAllData(dbId?: string): { accounts: Account[]; transactions: Transaction[] } {
  const targetDbId = dbId || getActiveDatabaseId();
  saveAccounts([], targetDbId);
  saveTransactions([], targetDbId);
  return {
    accounts: [],
    transactions: [],
  };
}

