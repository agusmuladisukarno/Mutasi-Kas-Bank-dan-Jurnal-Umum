import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Account, Transaction, DatabaseMeta, TransactionComment, ReportComment } from '../types';
import {
  loadDatabases,
  getVisibleDatabases,
  saveDatabases,
  saveAccounts,
  saveTransactions,
  loadAccounts,
  loadTransactions,
  loadTransactionComments,
  saveTransactionComments,
  loadReportComments,
  saveReportComments,
  isDeveloperModeActive,
  getCurrentUserEmail,
  getUserOwnerId,
} from './storage';
import { isDeveloperOrEditor, DEVELOPER_EMAIL } from './billingStorage';
import {
  dispatchTransactionCommentNotification,
  dispatchReportCommentNotification,
} from './notificationStorage';

const DB_METAS_COLLECTION = 'keuangan_databases';
const DB_DATA_COLLECTION = 'keuangan_app_data';

const syncedDbIds = new Set<string>();
const syncedDataDbIds = new Set<string>();

/**
 * Recursively cleans any undefined values from objects and arrays so Firestore setDoc does not throw.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === undefined) {
    return null as any;
  }
  if (data === null || typeof data !== 'object') {
    return data;
  }
  if (data instanceof Date) {
    return data.toISOString() as any;
  }
  if (Array.isArray(data)) {
    return data
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as any;
  }
  const cleanObj: Record<string, any> = {};
  for (const [key, val] of Object.entries(data as Record<string, any>)) {
    if (val !== undefined) {
      cleanObj[key] = sanitizeForFirestore(val);
    }
  }
  return cleanObj as T;
}

/**
 * Save Database Metadata to Firestore
 */
export async function syncDatabaseMetaToCloud(database: DatabaseMeta): Promise<void> {
  try {
    const docRef = doc(db, DB_METAS_COLLECTION, database.id);
    const cleanData = sanitizeForFirestore(database);
    await setDoc(docRef, cleanData, { merge: true });
    syncedDbIds.add(database.id);
  } catch (err: any) {
    if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded')) {
      console.warn('Firestore write quota exceeded for database meta.');
    } else {
      console.error('Failed to sync DB meta to cloud:', err);
    }
  }
}

/**
 * Delete Database from Cloud
 */
export async function deleteDatabaseFromCloud(dbId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, DB_METAS_COLLECTION, dbId));
    await deleteDoc(doc(db, DB_DATA_COLLECTION, dbId));
    syncedDbIds.delete(dbId);
    syncedDataDbIds.delete(dbId);
  } catch (err: any) {
    if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded')) {
      console.warn('Firestore write quota exceeded for database deletion.');
    } else {
      console.error('Failed to delete DB from cloud:', err);
    }
  }
}

/**
 * Save Accounts & Transactions for a specific database to Firestore
 */
export async function syncDataToCloud(
  dbId: string,
  accounts: Account[],
  transactions: Transaction[],
  transactionComments?: TransactionComment[],
  reportComments?: ReportComment[]
): Promise<void> {
  try {
    const docRef = doc(db, DB_DATA_COLLECTION, dbId);
    const payload = sanitizeForFirestore({
      dbId,
      accounts,
      transactions,
      transactionComments: transactionComments !== undefined ? transactionComments : loadTransactionComments(dbId),
      reportComments: reportComments !== undefined ? reportComments : loadReportComments(dbId),
      updatedAt: new Date().toISOString(),
    });
    await setDoc(docRef, payload, { merge: true });
    syncedDataDbIds.add(dbId);
  } catch (err: any) {
    if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded')) {
      console.warn(`Firestore write quota exceeded for DB data (${dbId}).`);
    } else {
      console.error(`Failed to sync data to cloud for DB ${dbId}:`, err);
    }
  }
}

/**
 * Subscribe to Database Metas in Firestore for current user or all (if dev mode)
 */
export function subscribeCloudDatabases(
  onUpdate: (dbs: DatabaseMeta[]) => void
): () => void {
  const colRef = collection(db, DB_METAS_COLLECTION);
  const currentUserEmail = getCurrentUserEmail()?.trim().toLowerCase();
  const currentUserId = getUserOwnerId()?.trim().toLowerCase();
  const isDev =
    isDeveloperModeActive() ||
    (currentUserEmail && isDeveloperOrEditor(currentUserEmail)) ||
    (currentUserEmail && currentUserEmail === DEVELOPER_EMAIL.toLowerCase());

  return onSnapshot(
    colRef,
    async (snapshot: any) => {
      const cloudDbsMap = new Map<string, DatabaseMeta>();
      if (snapshot && !snapshot.empty) {
        snapshot.forEach((docSnap: any) => {
          const data = docSnap.data() as DatabaseMeta;
          const owner = (data.ownerId || '').trim().toLowerCase();
          const ownerName = (data.ownerName || '').trim().toLowerCase();
          const deletedBy = (data.deletedByEmail || '').trim().toLowerCase();

          if (!isDev && (data.id === 'db-default' || owner === 'developer')) {
            return; // Hide developer system database for regular users
          }

          const isMine =
            isDev ||
            (currentUserEmail &&
              (owner === currentUserEmail ||
                ownerName === currentUserEmail ||
                deletedBy === currentUserEmail ||
                (Array.isArray(data.adminEmails) &&
                  data.adminEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)) ||
                (Array.isArray(data.viewerEmails) &&
                  data.viewerEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)))) ||
            (currentUserId && owner === currentUserId);

          if (isMine) {
            cloudDbsMap.set(data.id, data);
          }
        });
      }

      // Check local DBs and push any missing to cloud once
      const localDbs = loadDatabases();
      localDbs.forEach((localDb) => {
        const owner = (localDb.ownerId || '').trim().toLowerCase();
        if (!isDev && (localDb.id === 'db-default' || owner === 'developer')) {
          return; // Skip system sample database for regular users
        }
        const isMine =
          (currentUserEmail &&
            (owner === currentUserEmail ||
              (Array.isArray(localDb.adminEmails) &&
                localDb.adminEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)) ||
              (Array.isArray(localDb.viewerEmails) &&
                localDb.viewerEmails.some((e) => (e || '').trim().toLowerCase() === currentUserEmail)))) ||
          (currentUserId && owner === currentUserId);
        if (isDev || isMine) {
          if (!cloudDbsMap.has(localDb.id)) {
            cloudDbsMap.set(localDb.id, localDb);
            if (!syncedDbIds.has(localDb.id)) {
              syncedDbIds.add(localDb.id);
              syncDatabaseMetaToCloud(localDb);
              const accs = loadAccounts(localDb.id);
              const trxs = loadTransactions(localDb.id);
              const trxComms = loadTransactionComments(localDb.id);
              const repComms = loadReportComments(localDb.id);
              syncDataToCloud(localDb.id, accs, trxs, trxComms, repComms);
            }
          }
        }
      });

      // Hydrate accounts, transactions, and comments for cloud databases if not present locally
      for (const cloudDb of Array.from(cloudDbsMap.values())) {
        const localAccsKey = `keuangan_app_accounts_${cloudDb.id}`;
        if (!localStorage.getItem(localAccsKey)) {
          try {
            const cloudData = await fetchDatabaseDataFromCloud(cloudDb.id);
            if (cloudData.accounts.length > 0 || cloudData.transactions.length > 0) {
              saveAccounts(cloudData.accounts, cloudDb.id);
              saveTransactions(cloudData.transactions, cloudDb.id);
            }
            if (cloudData.transactionComments && cloudData.transactionComments.length > 0) {
              saveTransactionComments(cloudData.transactionComments, cloudDb.id);
            }
            if (cloudData.reportComments && cloudData.reportComments.length > 0) {
              saveReportComments(cloudData.reportComments, cloudDb.id);
            }
          } catch (e) {
            console.warn(`Failed auto-hydrating data for DB ${cloudDb.id}:`, e);
          }
        }
      }

      // Merge into local storage without wiping other sessions' databases
      const existingAllLocal = loadDatabases();
      const allLocalMap = new Map<string, DatabaseMeta>();
      existingAllLocal.forEach((d) => allLocalMap.set(d.id, d));
      cloudDbsMap.forEach((d, id) => allLocalMap.set(id, d));

      const mergedAllDbs = Array.from(allLocalMap.values()).sort(
        (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
      );

      saveDatabases(mergedAllDbs);
      onUpdate(getVisibleDatabases());
    },
    (error: any) => {
      if (error?.code === 'resource-exhausted' || error?.message?.includes('Quota limit exceeded')) {
        console.warn('Firestore quota reached for databases listener. Falling back to local data.');
      } else if (error?.code === 'unavailable' || error?.message?.includes('Could not reach Cloud Firestore')) {
        console.warn('Firestore offline / backend unavailable. Falling back to local storage.');
      } else {
        console.warn('Firestore databases listener warning:', error);
      }
      onUpdate(getVisibleDatabases());
    }
  );
}

/**
 * Subscribe to Accounts and Transactions for active DB
 */
export function subscribeCloudDatabaseData(
  dbId: string,
  onUpdate: (accounts: Account[], transactions: Transaction[]) => void
): () => void {
  const docRef = doc(db, DB_DATA_COLLECTION, dbId);
  return onSnapshot(
    docRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const accs: Account[] = data.accounts || [];
        const trxs: Transaction[] = data.transactions || [];
        const trxComments: TransactionComment[] = data.transactionComments || [];
        const repComments: ReportComment[] = data.reportComments || [];

        const localAccsRaw = localStorage.getItem(`keuangan_app_accounts_${dbId}`);
        const localTrxsRaw = localStorage.getItem(`keuangan_app_transactions_${dbId}`);
        const newAccsRaw = JSON.stringify(accs);
        const newTrxsRaw = JSON.stringify(trxs);

        const localTrxComments = loadTransactionComments(dbId);
        const localRepComments = loadReportComments(dbId);

        if (Array.isArray(data.transactionComments)) {
          // Check for newly arrived comments from other users
          const localIds = new Set(localTrxComments.map((c) => c.id));
          const newRemoteTrxComments = trxComments.filter((c) => !localIds.has(c.id));

          saveTransactionComments(trxComments, dbId);

          const myEmail = getCurrentUserEmail();
          newRemoteTrxComments.forEach((c) => {
            if (!myEmail || c.authorEmail?.toLowerCase() !== myEmail) {
              const parent = c.parentId ? trxComments.find((p) => p.id === c.parentId) : null;
              dispatchTransactionCommentNotification(c, parent);
            }
          });
        }

        if (Array.isArray(data.reportComments)) {
          // Check for newly arrived comments from other users
          const localRepIds = new Set(localRepComments.map((c) => c.id));
          const newRemoteRepComments = repComments.filter((c) => !localRepIds.has(c.id));

          saveReportComments(repComments, dbId);

          const myEmail = getCurrentUserEmail();
          newRemoteRepComments.forEach((c) => {
            if (!myEmail || c.authorEmail?.toLowerCase() !== myEmail) {
              const parent = c.parentId ? repComments.find((p) => p.id === c.parentId) : null;
              dispatchReportCommentNotification(c, parent);
            }
          });
        }

        if (localAccsRaw !== newAccsRaw || localTrxsRaw !== newTrxsRaw) {
          saveAccounts(accs, dbId);
          saveTransactions(trxs, dbId);
          onUpdate(accs, trxs);
        }
      } else {
        if (!syncedDataDbIds.has(dbId)) {
          syncedDataDbIds.add(dbId);
          const localAccs = loadAccounts(dbId);
          const localTrxs = loadTransactions(dbId);
          const localTrxComments = loadTransactionComments(dbId);
          const localRepComments = loadReportComments(dbId);
          syncDataToCloud(dbId, localAccs, localTrxs, localTrxComments, localRepComments);
        }
      }
    },
    (error: any) => {
      if (error?.code === 'resource-exhausted' || error?.message?.includes('Quota limit exceeded')) {
        console.warn(`Firestore quota reached for data listener (${dbId}). Using local storage.`);
      } else if (error?.code === 'unavailable' || error?.message?.includes('Could not reach Cloud Firestore')) {
        console.warn(`Firestore offline / backend unavailable for ${dbId}. Using local storage.`);
      } else {
        console.warn(`Firestore data listener warning for ${dbId}:`, error);
      }
      onUpdate(loadAccounts(dbId), loadTransactions(dbId));
    }
  );
}

/**
 * Developer helper: Fetch ALL database metadata from Cloud Firestore
 */
export async function fetchAllCloudDatabasesForDeveloper(): Promise<DatabaseMeta[]> {
  try {
    const colRef = collection(db, DB_METAS_COLLECTION);
    const snapshot = await getDocs(colRef);
    const cloudDbsMap = new Map<string, DatabaseMeta>();

    if (snapshot && !snapshot.empty) {
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as DatabaseMeta;
        cloudDbsMap.set(data.id, data);
      });
    }

    // Include local databases
    const localDbs = loadDatabases();
    localDbs.forEach((localDb) => {
      if (!cloudDbsMap.has(localDb.id)) {
        cloudDbsMap.set(localDb.id, localDb);
      }
    });

    return Array.from(cloudDbsMap.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  } catch (err) {
    console.warn('Failed to fetch all databases for developer from cloud, returning local databases:', err);
    return loadDatabases();
  }
}

/**
 * Developer helper: Fetch Accounts and Transactions for a specific database ID from Cloud
 */
export async function fetchDatabaseDataFromCloud(dbId: string): Promise<{
  accounts: Account[];
  transactions: Transaction[];
  transactionComments?: TransactionComment[];
  reportComments?: ReportComment[];
}> {
  try {
    const docRef = doc(db, DB_DATA_COLLECTION, dbId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      const accs = data.accounts || [];
      const trxs = data.transactions || [];
      const trxComms = data.transactionComments || [];
      const repComms = data.reportComments || [];

      if (Array.isArray(data.transactionComments)) {
        saveTransactionComments(trxComms, dbId);
      }
      if (Array.isArray(data.reportComments)) {
        saveReportComments(repComms, dbId);
      }

      return {
        accounts: accs,
        transactions: trxs,
        transactionComments: trxComms,
        reportComments: repComms,
      };
    }
  } catch (err) {
    console.warn(`Failed to fetch cloud data for DB ${dbId}:`, err);
  }

  // Fallback to local
  return {
    accounts: loadAccounts(dbId),
    transactions: loadTransactions(dbId),
    transactionComments: loadTransactionComments(dbId),
    reportComments: loadReportComments(dbId),
  };
}

