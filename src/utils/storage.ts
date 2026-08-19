import { Account, Transaction, DatabaseMeta, DatabaseBackupPayload, ReportComment, TransactionComment } from '../types';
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
  name: 'Database Yayasan Utama',
  companyName: 'Yayasan Amanah Nusantara',
  description: 'Database pembukuan entitas nirlaba & sosial (Standar ISAK 35 / PSAK 45)',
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
    return userEmail.trim().toLowerCase();
  }
  let id = localStorage.getItem(STORAGE_KEY_USER_OWNER_ID);
  if (!id) {
    id = 'user_' + Math.random().toString(36).substring(2, 8);
    localStorage.setItem(STORAGE_KEY_USER_OWNER_ID, id);
  }
  return id;
}

/**
 * When a user logs in via SSO, claim any temporary or guest-owned databases in local storage
 * so they become owned by this user, visible to them, and synced to Cloud Firestore under their account.
 */
export function claimGuestDatabasesForUser(userEmail: string, userName?: string): void {
  if (!userEmail) return;
  const cleanEmail = userEmail.trim().toLowerCase();
  const raw = localStorage.getItem(STORAGE_KEY_DATABASES);
  if (!raw) return;

  try {
    const dbs: DatabaseMeta[] = JSON.parse(raw);
    if (!Array.isArray(dbs)) return;

    let updated = false;
    const claimedDbs: DatabaseMeta[] = dbs.map((db) => {
      // NEVER claim system default or developer sample databases!
      if (db.id === 'db-default' || (db.ownerId || '').trim().toLowerCase() === 'developer') {
        if (db.ownerId !== 'developer') {
          updated = true;
          return {
            ...db,
            ownerId: 'developer',
            ownerName: 'Pengembang System',
          };
        }
        return db;
      }

      const owner = (db.ownerId || '').trim().toLowerCase();
      // If owned by a guest session (e.g. user_xxx, guest, or empty), claim it for the logged-in user!
      const isGuestOwner = owner.startsWith('user_') || owner === '' || owner === 'guest';
      if (isGuestOwner) {
        updated = true;
        return {
          ...db,
          ownerId: cleanEmail,
          ownerName: userName || cleanEmail,
          updatedAt: new Date().toISOString(),
        };
      }
      return db;
    });

    if (updated) {
      localStorage.setItem(STORAGE_KEY_DATABASES, JSON.stringify(claimedDbs));
    }
  } catch (err) {
    console.error('Failed to claim guest databases:', err);
  }
}

export function setCurrentUserAuth(email: string | null, displayName: string | null, uid: string): void {
  if (email) {
    const cleanEmail = email.trim().toLowerCase();
    localStorage.setItem('keuangan_app_user_email', cleanEmail);
    localStorage.setItem(STORAGE_KEY_USER_OWNER_ID, cleanEmail);
    claimGuestDatabasesForUser(cleanEmail, displayName || undefined);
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
  return (localStorage.getItem('keuangan_app_user_email') || '').trim().toLowerCase();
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
// Ensure all existing databases have an ownerId and subscriptionActiveUntil, and purge items in trash older than 30 days
    const nowMs = Date.now();
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

    const sanitizedDbs: DatabaseMeta[] = [];
    let updated = false;

    dbs.forEach((db) => {
      // Auto purge permanently if in trash for > 30 days
      if (db.isDeleted && db.deletedAt) {
        const deletedMs = new Date(db.deletedAt).getTime();
        if (nowMs - deletedMs >= THIRTY_DAYS_MS) {
          updated = true;
          localStorage.removeItem(getDbAccountKey(db.id));
          localStorage.removeItem(getDbTransactionKey(db.id));
          return; // Skip keeping this DB in storage
        }
      }

      let modified = false;
      const newDb = { ...db };

      if (newDb.id === 'db-default' || (newDb.ownerId || '').trim().toLowerCase() === 'developer') {
        if (newDb.ownerId !== 'developer' || newDb.ownerName !== 'Pengembang System') {
          newDb.ownerId = 'developer';
          newDb.ownerName = 'Pengembang System';
          modified = true;
        }
      } else if (!newDb.ownerId) {
        newDb.ownerId = 'developer';
        newDb.ownerName = 'Pengembang System';
        modified = true;
      }

      // Ensure database-specific subscription active date exists (default 30 days trial from creation)
      if (!newDb.subscriptionActiveUntil) {
        const createDate = newDb.createdAt ? new Date(newDb.createdAt) : new Date();
        const trialEnd = new Date(createDate);
        trialEnd.setDate(trialEnd.getDate() + 30);
        newDb.subscriptionActiveUntil = trialEnd.toISOString().split('T')[0];
        newDb.subscriptionStatus = 'TRIAL';
        modified = true;
      }

      if (modified) {
        updated = true;
      }
      sanitizedDbs.push(newDb);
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

// Load databases helper
export function isUserDatabaseOwner(db: DatabaseMeta, userEmail?: string): boolean {
  if (isDeveloperModeActive()) return true;
  const currentEmail = (userEmail || getCurrentUserEmail()).trim().toLowerCase();
  const currentId = getUserOwnerId().trim().toLowerCase();
  const owner = (db.ownerId || '').trim().toLowerCase();
  if (owner === 'developer') return false;
  return (Boolean(currentEmail) && owner === currentEmail) || (Boolean(currentId) && owner === currentId);
}

export function isUserDatabaseAdmin(db: DatabaseMeta, userEmail?: string): boolean {
  if (isUserDatabaseOwner(db, userEmail)) return false; // Owner is owner
  const currentEmail = (userEmail || getCurrentUserEmail()).trim().toLowerCase();
  if (!currentEmail || !Array.isArray(db.adminEmails)) return false;
  return db.adminEmails.some((e) => (e || '').trim().toLowerCase() === currentEmail);
}

export function isUserDatabaseViewer(db: DatabaseMeta, userEmail?: string): boolean {
  if (isUserDatabaseOwner(db, userEmail) || isUserDatabaseAdmin(db, userEmail)) return false;
  const currentEmail = (userEmail || getCurrentUserEmail()).trim().toLowerCase();
  if (!currentEmail || !Array.isArray(db.viewerEmails)) return false;
  return db.viewerEmails.some((e) => (e || '').trim().toLowerCase() === currentEmail);
}

export function getUserRoleInDatabase(db: DatabaseMeta, userEmail?: string): 'OWNER' | 'ADMIN' | 'VIEWER' | 'NONE' {
  if (isDeveloperModeActive()) return 'OWNER';
  if (isUserDatabaseOwner(db, userEmail)) return 'OWNER';
  if (isUserDatabaseAdmin(db, userEmail)) return 'ADMIN';
  if (isUserDatabaseViewer(db, userEmail)) return 'VIEWER';
  return 'NONE';
}

export function canUserEditDatabaseContent(db?: DatabaseMeta | null, userEmail?: string): boolean {
  if (isDeveloperModeActive()) return true;
  if (!db) return true;
  if (!userEmail) return true; // Guest / local mode
  const role = getUserRoleInDatabase(db, userEmail);
  return role === 'OWNER' || role === 'ADMIN';
}

export function canUserDeleteDatabase(db: DatabaseMeta, userEmail?: string): boolean {
  if (isDeveloperModeActive()) return true;
  // ONLY OWNER can delete database!
  return isUserDatabaseOwner(db, userEmail);
}

export function canUserManageAdmins(db: DatabaseMeta, userEmail?: string): boolean {
  if (isDeveloperModeActive()) return true;
  const currentEmail = (userEmail || getCurrentUserEmail()).trim().toLowerCase();
  if (!currentEmail && (!db.ownerId || db.ownerId === 'developer')) return true;
  // Both OWNER and ADMIN can manage administrators and viewers
  return isUserDatabaseOwner(db, currentEmail) || isUserDatabaseAdmin(db, currentEmail) || (!db.ownerId || db.ownerId === 'developer');
}

export function addAdminToDatabase(dbId: string, emailToAdd: string): DatabaseMeta | null {
  const cleanEmail = emailToAdd.trim().toLowerCase();
  if (!cleanEmail) return null;
  const dbs = loadDatabases();
  let updatedMeta: DatabaseMeta | null = null;
  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      const existingAdmins = (db.adminEmails || []).map((e) => (e || '').trim().toLowerCase());
      // Also remove from viewers if promoted to admin
      const existingViewers = (db.viewerEmails || []).map((e) => (e || '').trim().toLowerCase()).filter((e) => e !== cleanEmail);
      if (!existingAdmins.includes(cleanEmail)) {
        updatedMeta = {
          ...db,
          adminEmails: [...(db.adminEmails || []), cleanEmail],
          viewerEmails: existingViewers,
          updatedAt: new Date().toISOString(),
        };
        return updatedMeta;
      }
      updatedMeta = db;
      return db;
    }
    return db;
  });
  if (updatedMeta) {
    saveDatabases(updatedDbs);
  }
  return updatedMeta;
}

export function removeAdminFromDatabase(dbId: string, emailToRemove: string): DatabaseMeta | null {
  const cleanEmail = emailToRemove.trim().toLowerCase();
  if (!cleanEmail) return null;
  const dbs = loadDatabases();
  let updatedMeta: DatabaseMeta | null = null;
  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      const existingAdmins = (db.adminEmails || []).map((e) => (e || '').trim().toLowerCase());
      const filtered = existingAdmins.filter((e) => e !== cleanEmail);
      updatedMeta = {
        ...db,
        adminEmails: filtered,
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

export function addViewerToDatabase(dbId: string, emailToAdd: string, roleTitle?: string): DatabaseMeta | null {
  const cleanEmail = emailToAdd.trim().toLowerCase();
  if (!cleanEmail) return null;
  const initialRole = (roleTitle || 'Dewan Pengawas').trim();
  const dbs = loadDatabases();
  let updatedMeta: DatabaseMeta | null = null;
  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      const existingViewers = (db.viewerEmails || []).map((e) => (e || '').trim().toLowerCase());
      // Also remove from admins if demoted/set as viewer
      const existingAdmins = (db.adminEmails || []).map((e) => (e || '').trim().toLowerCase()).filter((e) => e !== cleanEmail);
      const currentRoles = { ...(db.viewerRoles || {}) };
      currentRoles[cleanEmail] = initialRole;

      if (!existingViewers.includes(cleanEmail)) {
        updatedMeta = {
          ...db,
          viewerEmails: [...(db.viewerEmails || []), cleanEmail],
          viewerRoles: currentRoles,
          adminEmails: existingAdmins,
          updatedAt: new Date().toISOString(),
        };
        return updatedMeta;
      } else {
        // Just update role if already in viewerEmails
        updatedMeta = {
          ...db,
          viewerRoles: currentRoles,
          updatedAt: new Date().toISOString(),
        };
        return updatedMeta;
      }
    }
    return db;
  });
  if (updatedMeta) {
    saveDatabases(updatedDbs);
  }
  return updatedMeta;
}

export function updateViewerRoleInDatabase(dbId: string, email: string, newRoleTitle: string): DatabaseMeta | null {
  const cleanEmail = email.trim().toLowerCase();
  const cleanRole = newRoleTitle.trim();
  if (!cleanEmail || !cleanRole) return null;
  const dbs = loadDatabases();
  let updatedMeta: DatabaseMeta | null = null;
  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      const currentRoles = { ...(db.viewerRoles || {}) };
      currentRoles[cleanEmail] = cleanRole;
      updatedMeta = {
        ...db,
        viewerRoles: currentRoles,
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

export function removeViewerFromDatabase(dbId: string, emailToRemove: string): DatabaseMeta | null {
  const cleanEmail = emailToRemove.trim().toLowerCase();
  if (!cleanEmail) return null;
  const dbs = loadDatabases();
  let updatedMeta: DatabaseMeta | null = null;
  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      const existingViewers = (db.viewerEmails || []).map((e) => (e || '').trim().toLowerCase());
      const filtered = existingViewers.filter((e) => e !== cleanEmail);
      const currentRoles = { ...(db.viewerRoles || {}) };
      Object.keys(currentRoles).forEach((k) => {
        if (k.trim().toLowerCase() === cleanEmail) {
          delete currentRoles[k];
        }
      });
      updatedMeta = {
        ...db,
        viewerEmails: filtered,
        viewerRoles: currentRoles,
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

export function importViewersToDatabase(
  dbId: string,
  entries: Array<{ email: string; roleTitle: string }>,
  replaceExisting: boolean = false
): { updatedMeta: DatabaseMeta | null; addedCount: number; updatedCount: number } {
  const dbs = loadDatabases();
  let updatedMeta: DatabaseMeta | null = null;
  let addedCount = 0;
  let updatedCount = 0;

  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      const viewerEmailsMap = new Set(replaceExisting ? [] : (db.viewerEmails || []).map((e) => (e || '').trim().toLowerCase()));
      const viewerRolesMap: Record<string, string> = replaceExisting ? {} : { ...(db.viewerRoles || {}) };
      const currentAdmins = new Set((db.adminEmails || []).map((e) => (e || '').trim().toLowerCase()));

      for (const item of entries) {
        const cleanEmail = (item.email || '').trim().toLowerCase();
        const cleanRole = (item.roleTitle || 'Dewan Pengawas').trim() || 'Dewan Pengawas';
        if (!cleanEmail || !cleanEmail.includes('@')) continue;

        currentAdmins.delete(cleanEmail);

        if (viewerEmailsMap.has(cleanEmail)) {
          if (viewerRolesMap[cleanEmail] !== cleanRole) {
            updatedCount++;
          }
          viewerRolesMap[cleanEmail] = cleanRole;
        } else {
          viewerEmailsMap.add(cleanEmail);
          viewerRolesMap[cleanEmail] = cleanRole;
          addedCount++;
        }
      }

      updatedMeta = {
        ...db,
        viewerEmails: Array.from(viewerEmailsMap),
        viewerRoles: viewerRolesMap,
        adminEmails: Array.from(currentAdmins),
        updatedAt: new Date().toISOString(),
      };
      return updatedMeta;
    }
    return db;
  });

  if (updatedMeta) {
    saveDatabases(updatedDbs);
  }
  return { updatedMeta, addedCount, updatedCount };
}

export function getViewerRoleForUser(db?: DatabaseMeta | null, userEmail?: string): string | undefined {
  if (!db) return undefined;
  const cleanEmail = (userEmail || getCurrentUserEmail()).trim().toLowerCase();
  if (!cleanEmail || !db.viewerRoles) return undefined;
  return db.viewerRoles[cleanEmail];
}

/**
 * Returns the default designated role label for a user in the context of comments
 * - If viewer with defined role: returns e.g. "Auditor Independen", "Dewan Pengawas", "Komisaris"
 * - If owner: returns "Pemilik (Owner)" or "Pengurus Organisasi"
 * - If admin: returns "Administrator" or "Manajer Keuangan"
 */
export function getUserDesignatedRole(db?: DatabaseMeta | null, userEmail?: string): string {
  if (!db) return 'Dewan Pengawas';
  const cleanEmail = (userEmail || getCurrentUserEmail()).trim().toLowerCase();
  if (!cleanEmail) return 'Dewan Pengawas';

  if (isUserDatabaseOwner(db, cleanEmail)) {
    return 'Pemilik / Pengurus';
  }
  if (isUserDatabaseAdmin(db, cleanEmail)) {
    return 'Administrator';
  }
  if (isUserDatabaseViewer(db, cleanEmail)) {
    const customRole = getViewerRoleForUser(db, cleanEmail);
    if (customRole && customRole.trim()) {
      return customRole.trim();
    }
    return 'Dewan Pengawas';
  }
  return 'Dewan Pengawas';
}

/**
 * Returns databases visible to the current user (excludes databases in Trash).
 * - Developer Mode = sees ALL active databases from all users.
 * - Normal User = sees active databases created by this user (as Owner), shared as Administrator, OR shared as Viewer (Penglihat).
 */
export function getVisibleDatabases(): DatabaseMeta[] {
  const allDbs = loadDatabases();
  const activeDbs = allDbs.filter((db) => !db.isDeleted);

  if (isDeveloperModeActive()) {
    return activeDbs;
  }

  const currentUserId = getUserOwnerId()?.trim().toLowerCase();
  const currentUserEmail = getCurrentUserEmail()?.trim().toLowerCase();

  const userDbs = activeDbs.filter((db) => {
    // SYSTEM / DEVELOPER DATABASE (db-default or ownerId === 'developer') MUST NEVER BE SHOWN TO REGULAR USERS!
    if (db.id === 'db-default' || (db.ownerId || '').trim().toLowerCase() === 'developer') {
      return false;
    }

    const owner = (db.ownerId || '').trim().toLowerCase();
    if (currentUserEmail && owner === currentUserEmail) return true;
    if (currentUserId && owner === currentUserId) return true;

    // Check if user is in adminEmails (Administrator Access)
    if (
      currentUserEmail &&
      Array.isArray(db.adminEmails) &&
      db.adminEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)
    ) {
      return true;
    }

    // Check if user is in viewerEmails (Penglihat / Viewer Access)
    if (
      currentUserEmail &&
      Array.isArray(db.viewerEmails) &&
      db.viewerEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)
    ) {
      return true;
    }

    return false;
  });

  return userDbs;
}

/**
 * Returns deleted databases in Trash for current user or developer.
 */
export function getTrashDatabases(): DatabaseMeta[] {
  const allDbs = loadDatabases();
  const trashDbs = allDbs.filter((db) => db.isDeleted === true);

  if (isDeveloperModeActive()) {
    return trashDbs;
  }

  const currentUserId = getUserOwnerId()?.trim().toLowerCase();
  const currentUserEmail = getCurrentUserEmail()?.trim().toLowerCase();

  return trashDbs.filter((db) => {
    // SYSTEM / DEVELOPER DATABASE (db-default or ownerId === 'developer') MUST NEVER BE SHOWN TO REGULAR USERS!
    if (db.id === 'db-default' || (db.ownerId || '').trim().toLowerCase() === 'developer') {
      return false;
    }

    const owner = (db.ownerId || '').trim().toLowerCase();
    const deletedBy = (db.deletedByEmail || '').trim().toLowerCase();
    if (currentUserEmail && owner === currentUserEmail) return true;
    if (currentUserId && owner === currentUserId) return true;
    if (currentUserEmail && deletedBy === currentUserEmail) return true;

    // Check if user is in adminEmails (Administrator Access)
    if (
      currentUserEmail &&
      Array.isArray(db.adminEmails) &&
      db.adminEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)
    ) {
      return true;
    }

    // Check if user is in viewerEmails (Penglihat / Viewer Access)
    if (
      currentUserEmail &&
      Array.isArray(db.viewerEmails) &&
      db.viewerEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)
    ) {
      return true;
    }

    return false;
  });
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
    const fallbackId = visibleDbs[0]?.id || '';
    if (fallbackId) {
      setActiveDatabaseId(fallbackId);
    }
    return fallbackId;
  } catch (err) {
    return '';
  }
}

export function setActiveDatabaseId(dbId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_DB_ID, dbId);
  } catch (err) {
    console.error('Failed to set active database ID', err);
  }
}

export function getActiveDatabaseMeta(): DatabaseMeta | undefined {
  const activeId = getActiveDatabaseId();
  const visibleDbs = getVisibleDatabases();
  if (visibleDbs.length === 0) {
    return undefined;
  }
  return visibleDbs.find((db) => db.id === activeId) || visibleDbs[0];
}

export function sanitizeAccountCode(code: string): string {
  if (!code) return '';
  return code
    .replace(/^(nomor\s+telepon|phone\s+number|no\s*\.?\s*telp|telp|hp)\s*/i, '')
    .trim();
}

// Load accounts for specific DB ID (or active DB)
export function loadAccounts(dbId?: string): Account[] {
  const targetDbId = dbId || getActiveDatabaseId();
  if (!targetDbId) return [];
  const key = getDbAccountKey(targetDbId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      // If target DB has no accounts, seed defaults
      saveAccounts(INITIAL_ACCOUNTS, targetDbId);
      return INITIAL_ACCOUNTS;
    }
    const accounts: Account[] = JSON.parse(raw);
    return accounts.map((acc) => ({
      ...acc,
      code: sanitizeAccountCode(acc.code),
    }));
  } catch (err) {
    console.error(`Failed to load accounts for DB ${targetDbId}`, err);
    return INITIAL_ACCOUNTS;
  }
}

// Save accounts for specific DB ID (or active DB)
export function saveAccounts(accounts: Account[], dbId?: string): void {
  const targetDbId = dbId || getActiveDatabaseId();
  if (!targetDbId) return;
  const key = getDbAccountKey(targetDbId);
  try {
    const sanitized = accounts.map((acc) => ({
      ...acc,
      code: sanitizeAccountCode(acc.code),
    }));
    localStorage.setItem(key, JSON.stringify(sanitized));
    touchDatabaseTimestamp(targetDbId);
  } catch (err) {
    console.error(`Failed to save accounts for DB ${targetDbId}`, err);
  }
}

// Load transactions for specific DB ID (or active DB)
export function loadTransactions(dbId?: string): Transaction[] {
  const targetDbId = dbId || getActiveDatabaseId();
  if (!targetDbId) return [];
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
  const now = new Date();
  const nowIso = now.toISOString();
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

  // Default initial active period: 30 days trial for new database
  const trialEnd = new Date(now);
  trialEnd.setDate(trialEnd.getDate() + 30);
  const subscriptionActiveUntil = trialEnd.toISOString().split('T')[0];

  const newMeta: DatabaseMeta = {
    id: newDbId,
    name: params.name.trim(),
    companyName: params.companyName?.trim() || params.name.trim(),
    description: params.description?.trim() || '',
    createdAt: nowIso,
    updatedAt: nowIso,
    ownerId,
    ownerName,
    subscriptionActiveUntil,
    subscriptionStatus: 'TRIAL',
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
  data: Partial<DatabaseMeta>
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

/**
 * Check if a transaction date is locked by Cut-Off Date configuration
 */
export function isTransactionLockedByCutOff(
  transactionDate?: string | null,
  databaseMeta?: DatabaseMeta | null
): boolean {
  if (!transactionDate || !databaseMeta) return false;
  if (!databaseMeta.cutOffEnabled || !databaseMeta.cutOffDate) return false;

  // Comparison in YYYY-MM-DD format (ISO string sortable)
  const txDate = transactionDate.slice(0, 10);
  const cutOff = databaseMeta.cutOffDate.slice(0, 10);
  return txDate <= cutOff;
}

/**
 * Update Cut-Off Date settings for a database
 */
export function updateDatabaseCutOff(
  dbId: string,
  params: {
    cutOffEnabled: boolean;
    cutOffDate?: string;
    cutOffNote?: string;
    userEmail?: string;
    userName?: string;
  }
): DatabaseMeta | null {
  const nowIso = new Date().toISOString();
  const updaterName = params.userName || params.userEmail || getCurrentUserEmail() || 'Pengguna';

  return updateDatabase(dbId, {
    cutOffEnabled: params.cutOffEnabled,
    cutOffDate: params.cutOffDate ? params.cutOffDate.slice(0, 10) : undefined,
    cutOffNote: params.cutOffNote?.trim() || '',
    cutOffUpdatedBy: updaterName,
    cutOffUpdatedAt: nowIso,
  });
}

/**
 * Calculate Cut-Off transaction lock statistics
 */
export function getCutOffStatistics(
  transactions: Transaction[],
  cutOffDate?: string,
  cutOffEnabled?: boolean
): {
  isLocked: boolean;
  cutOffDate: string;
  totalTransactions: number;
  lockedCount: number;
  unlockedCount: number;
  earliestLockedDate: string | null;
  latestLockedDate: string | null;
} {
  const isLocked = Boolean(cutOffEnabled && cutOffDate);
  const targetCutOff = (cutOffDate || '').slice(0, 10);

  if (!isLocked || !targetCutOff) {
    return {
      isLocked: false,
      cutOffDate: '',
      totalTransactions: transactions.length,
      lockedCount: 0,
      unlockedCount: transactions.length,
      earliestLockedDate: null,
      latestLockedDate: null,
    };
  }

  let lockedCount = 0;
  let unlockedCount = 0;
  let earliestDate: string | null = null;
  let latestDate: string | null = null;

  transactions.forEach((t) => {
    const d = (t.date || '').slice(0, 10);
    if (!d) return;

    if (d <= targetCutOff) {
      lockedCount++;
      if (!earliestDate || d < earliestDate) earliestDate = d;
      if (!latestDate || d > latestDate) latestDate = d;
    } else {
      unlockedCount++;
    }
  });

  return {
    isLocked: true,
    cutOffDate: targetCutOff,
    totalTransactions: transactions.length,
    lockedCount,
    unlockedCount,
    earliestLockedDate: earliestDate,
    latestLockedDate: latestDate,
  };
}

/**
 * Move database to Trash / Keranjang Sampah (Soft Delete).
 * Will be stored for 30 days before permanent removal.
 */
export function softDeleteDatabase(dbId: string): boolean {
  const dbs = loadDatabases();
  const visibleDbs = getVisibleDatabases();

  // Allow soft delete if there are other visible DBs or we will auto-create one
  const targetDb = dbs.find((db) => db.id === dbId);
  if (!targetDb) return false;

  // Strict role check: Only Owner (or Developer in Dev Mode) can delete database!
  if (!canUserDeleteDatabase(targetDb)) {
    throw new Error('Akses Ditolak: Hanya Pemilik Database yang memiliki hak akses untuk menghapus database ini.');
  }

  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      return {
        ...db,
        isDeleted: true,
        deletedAt: new Date().toISOString(),
        deletedByEmail: getCurrentUserEmail() || db.ownerId,
        updatedAt: new Date().toISOString(),
      };
    }
    return db;
  });

  saveDatabases(updatedDbs);

  // If deleted active DB, switch to another visible DB or auto-create clean DB
  const activeId = getActiveDatabaseId();
  if (activeId === dbId) {
    const remainingVisible = visibleDbs.filter((d) => d.id !== dbId);
    if (remainingVisible.length > 0) {
      setActiveDatabaseId(remainingVisible[0].id);
    } else {
      // Auto-create clean database for user
      const freshDb = createDatabase({
        name: 'Database Pembukuan',
        companyName: 'Perusahaan Baru',
        description: 'Database otomatis setelah pembukuan sebelumnya dihapus',
      });
      setActiveDatabaseId(freshDb.id);
    }
  }

  return true;
}

/**
 * Restore database from Trash back to active list.
 */
export function restoreDatabaseFromTrash(dbId: string): boolean {
  const dbs = loadDatabases();
  let found = false;

  const updatedDbs = dbs.map((db) => {
    if (db.id === dbId) {
      found = true;
      return {
        ...db,
        isDeleted: false,
        deletedAt: undefined,
        deletedByEmail: undefined,
        updatedAt: new Date().toISOString(),
      };
    }
    return db;
  });

  if (found) {
    saveDatabases(updatedDbs);
  }
  return found;
}

/**
 * Permanently delete database and remove all stored COA & transactions.
 */
export function permanentlyDeleteDatabase(dbId: string): boolean {
  const dbs = loadDatabases();
  const targetDb = dbs.find((db) => db.id === dbId);
  if (targetDb && !canUserDeleteDatabase(targetDb)) {
    throw new Error('Akses Ditolak: Hanya Pemilik Database yang memiliki hak akses untuk menghapus permanen database ini.');
  }

  const updatedDbs = dbs.filter((db) => db.id !== dbId);
  saveDatabases(updatedDbs);

  // Clear local storage data
  localStorage.removeItem(getDbAccountKey(dbId));
  localStorage.removeItem(getDbTransactionKey(dbId));

  // If active ID was deleted, switch active database
  const activeId = getActiveDatabaseId();
  if (activeId === dbId) {
    const visible = getVisibleDatabases();
    if (visible.length > 0) {
      setActiveDatabaseId(visible[0].id);
    } else {
      const freshDb = createDatabase({
        name: 'Database Pembukuan',
        companyName: 'Perusahaan Baru',
        description: 'Database baru setelah penghapusan permanen',
      });
      setActiveDatabaseId(freshDb.id);
    }
  }

  return true;
}

// Legacy alias for deleteDatabase -> softDeleteDatabase
export function deleteDatabase(dbId: string): boolean {
  return softDeleteDatabase(dbId);
}

/**
 * Update active subscription expiration date for a specific database.
 */
export function updateDatabaseSubscription(dbId: string, newActiveUntilDate: string): DatabaseMeta | null {
  const today = new Date().toISOString().split('T')[0];
  const status = newActiveUntilDate >= today ? 'ACTIVE' : 'EXPIRED';
  return updateDatabase(dbId, {
    subscriptionActiveUntil: newActiveUntilDate,
    subscriptionStatus: status,
  });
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

const STORAGE_KEY_REPORT_COMMENTS_PREFIX = 'keuangan_app_report_comments_v1_';

export function loadReportComments(dbId?: string): ReportComment[] {
  const targetDbId = dbId || getActiveDatabaseId();
  const raw = localStorage.getItem(`${STORAGE_KEY_REPORT_COMMENTS_PREFIX}${targetDbId}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to parse report comments:', err);
    return [];
  }
}

export function saveReportComments(comments: ReportComment[], dbId?: string): void {
  const targetDbId = dbId || getActiveDatabaseId();
  localStorage.setItem(`${STORAGE_KEY_REPORT_COMMENTS_PREFIX}${targetDbId}`, JSON.stringify(comments));
}

const STORAGE_KEY_TRANSACTION_COMMENTS_PREFIX = 'keuangan_app_trx_comments_v1_';

export function loadTransactionComments(dbId?: string): TransactionComment[] {
  const targetDbId = dbId || getActiveDatabaseId();
  const raw = localStorage.getItem(`${STORAGE_KEY_TRANSACTION_COMMENTS_PREFIX}${targetDbId}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to parse transaction comments:', err);
    return [];
  }
}

export function saveTransactionComments(comments: TransactionComment[], dbId?: string): void {
  const targetDbId = dbId || getActiveDatabaseId();
  localStorage.setItem(`${STORAGE_KEY_TRANSACTION_COMMENTS_PREFIX}${targetDbId}`, JSON.stringify(comments));
}

export function loadCommentsForTransaction(transactionId: string, dbId?: string): TransactionComment[] {
  const all = loadTransactionComments(dbId);
  return all.filter((c) => c.transactionId === transactionId);
}

/**
 * Checks if a user has administrator / owner rights over the current database/application.
 */
export function isUserDatabaseAdminOrOwner(dbMeta?: DatabaseMeta | null, userEmail?: string | null): boolean {
  if (isDeveloperModeActive()) return true;
  if (!userEmail) return true; // Guest / local mode has full admin access
  const cleanEmail = userEmail.trim().toLowerCase();
  if (cleanEmail === DEVELOPER_EMAIL.toLowerCase()) return true;
  if (!dbMeta) return true;

  const owner = (dbMeta.ownerId || '').trim().toLowerCase();
  if (owner === cleanEmail || owner === 'developer' || owner === 'guest' || owner.startsWith('user_')) {
    return true;
  }

  if (dbMeta.adminEmails && dbMeta.adminEmails.some((e) => e.trim().toLowerCase() === cleanEmail)) {
    return true;
  }

  return false;
}



