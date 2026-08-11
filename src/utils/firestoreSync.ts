import {
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  collection,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Account, Transaction, DatabaseMeta } from '../types';
import {
  loadDatabases,
  getVisibleDatabases,
  saveDatabases,
  saveAccounts,
  saveTransactions,
  loadAccounts,
  loadTransactions,
  isDeveloperModeActive,
  getCurrentUserEmail,
  getUserOwnerId,
} from './storage';

const DB_METAS_COLLECTION = 'keuangan_databases';
const DB_DATA_COLLECTION = 'keuangan_app_data';

const syncedDbIds = new Set<string>();
const syncedDataDbIds = new Set<string>();

/**
 * Save Database Metadata to Firestore
 */
export async function syncDatabaseMetaToCloud(database: DatabaseMeta): Promise<void> {
  try {
    const docRef = doc(db, DB_METAS_COLLECTION, database.id);
    await setDoc(docRef, database, { merge: true });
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
  transactions: Transaction[]
): Promise<void> {
  try {
    const docRef = doc(db, DB_DATA_COLLECTION, dbId);
    await setDoc(
      docRef,
      {
        dbId,
        accounts,
        transactions,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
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
  const currentUserEmail = getCurrentUserEmail();
  const currentUserId = getUserOwnerId();
  const isDev = isDeveloperModeActive();

  const ownerKey = currentUserEmail || currentUserId;

  let q = colRef as any;
  if (!isDev && ownerKey) {
    q = query(colRef, where('ownerId', '==', ownerKey));
  }

  return onSnapshot(
    q,
    (snapshot: any) => {
      const cloudDbsMap = new Map<string, DatabaseMeta>();
      if (snapshot && !snapshot.empty) {
        snapshot.forEach((docSnap: any) => {
          const data = docSnap.data() as DatabaseMeta;
          cloudDbsMap.set(data.id, data);
        });
      }

      // Check local DBs and push any missing to cloud once
      const localDbs = loadDatabases();
      localDbs.forEach((localDb) => {
        const isMine =
          localDb.ownerId === currentUserEmail ||
          (currentUserId && localDb.ownerId === currentUserId);
        if (isDev || isMine) {
          if (!cloudDbsMap.has(localDb.id)) {
            cloudDbsMap.set(localDb.id, localDb);
            if (!syncedDbIds.has(localDb.id)) {
              syncedDbIds.add(localDb.id);
              syncDatabaseMetaToCloud(localDb);
              const accs = loadAccounts(localDb.id);
              const trxs = loadTransactions(localDb.id);
              syncDataToCloud(localDb.id, accs, trxs);
            }
          }
        }
      });

      const combinedDbs = Array.from(cloudDbsMap.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

      const existingRaw = localStorage.getItem('keuangan_databases_meta_v1');
      const newRaw = JSON.stringify(combinedDbs);
      if (existingRaw !== newRaw) {
        saveDatabases(combinedDbs);
        onUpdate(getVisibleDatabases());
      }
    },
    (error: any) => {
      if (error?.code === 'resource-exhausted' || error?.message?.includes('Quota limit exceeded')) {
        console.warn('Firestore quota reached for databases listener. Falling back to local data.');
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

        const localAccsRaw = localStorage.getItem(`keuangan_accs_${dbId}`);
        const localTrxsRaw = localStorage.getItem(`keuangan_trxs_${dbId}`);
        const newAccsRaw = JSON.stringify(accs);
        const newTrxsRaw = JSON.stringify(trxs);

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
          syncDataToCloud(dbId, localAccs, localTrxs);
        }
      }
    },
    (error: any) => {
      if (error?.code === 'resource-exhausted' || error?.message?.includes('Quota limit exceeded')) {
        console.warn(`Firestore quota reached for data listener (${dbId}). Using local storage.`);
      } else {
        console.warn(`Firestore data listener warning for ${dbId}:`, error);
      }
      onUpdate(loadAccounts(dbId), loadTransactions(dbId));
    }
  );
}
