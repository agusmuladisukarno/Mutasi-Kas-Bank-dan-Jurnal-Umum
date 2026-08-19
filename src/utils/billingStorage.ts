import { doc, setDoc, onSnapshot, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isDeveloperModeActive, getCurrentUserEmail, loadDatabases, saveDatabases, updateDatabaseSubscription } from './storage';
import { sanitizeForFirestore } from './firestoreSync';

export const DEVELOPER_EMAIL = 'srimuladi.agus@gmail.com';

export interface Voucher {
  id: string;
  code: string;
  months: number;
  description: string;
  createdAt: string;
  expiresAt?: string; // Valid until date for the voucher code
  isClaimed: boolean;
  claimedByEmail?: string;
  claimedAt?: string;
  createdByEmail: string;
}

export interface UserSubscription {
  userEmail: string;
  userName?: string;
  status: 'ACTIVE' | 'EXPIRED' | 'TRIAL';
  activeUntil: string; // YYYY-MM-DD
  planName?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionInvoice {
  id: string;
  userEmail: string;
  userName?: string;
  periodMonths: number;
  amount: number;
  status: 'PAID' | 'UNPAID' | 'CANCELLED';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: string;
  notes?: string;
}

const STORAGE_KEY_VOUCHERS = 'keuangan_app_vouchers_v1';
const STORAGE_KEY_SUBSCRIPTIONS = 'keuangan_app_subscriptions_v1';
const STORAGE_KEY_INVOICES = 'keuangan_app_invoices_v1';
const STORAGE_KEY_EDITORS = 'keuangan_app_editors_v1';

const BILLING_FIRESTORE_COLLECTION = 'keuangan_billing_system';
const BILLING_FIRESTORE_DOC = 'main_billing_data';

// --- Editors Management ---
export function getEditorEmails(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EDITORS);
    let list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(DEVELOPER_EMAIL)) {
      list.push(DEVELOPER_EMAIL);
    }
    return list;
  } catch (err) {
    return [DEVELOPER_EMAIL];
  }
}

export function saveEditorEmails(emails: string[]): void {
  try {
    const sanitized = Array.from(new Set([DEVELOPER_EMAIL, ...emails.map(e => e.trim().toLowerCase())]));
    localStorage.setItem(STORAGE_KEY_EDITORS, JSON.stringify(sanitized));
    syncBillingToCloud();
  } catch (err) {
    console.error('Failed to save editor emails', err);
  }
}

export function isDeveloperOrEditor(email?: string | null): boolean {
  if (isDeveloperModeActive()) return true;
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  if (lower === DEVELOPER_EMAIL.toLowerCase()) return true;
  const editors = getEditorEmails();
  return editors.some(e => e.toLowerCase() === lower);
}

// --- Vouchers Management ---
export function getVouchers(): Voucher[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VOUCHERS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

export function saveVouchers(vouchers: Voucher[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_VOUCHERS, JSON.stringify(vouchers));
    syncBillingToCloud();
  } catch (err) {
    console.error('Failed to save vouchers', err);
  }
}

export function generateVoucherCode(months: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let randomPart = '';
  for (let i = 0; i < 6; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `VCR-${months}M-${randomPart}`;
}

export function createVouchers(params: {
  count: number;
  months: number;
  description: string;
  expiresAtDays?: number;
  createdByEmail: string;
}): Voucher[] {
  const existing = getVouchers();
  const newVouchers: Voucher[] = [];
  const now = new Date();

  let expiryDateStr: string | undefined = undefined;
  if (params.expiresAtDays && params.expiresAtDays > 0) {
    const exp = new Date(now);
    exp.setDate(exp.getDate() + params.expiresAtDays);
    expiryDateStr = exp.toISOString().split('T')[0];
  }

  for (let i = 0; i < params.count; i++) {
    let code = generateVoucherCode(params.months);
    while (existing.some(v => v.code === code) || newVouchers.some(v => v.code === code)) {
      code = generateVoucherCode(params.months);
    }

    newVouchers.push({
      id: `vcr_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
      code,
      months: params.months,
      description: params.description || `Voucher Langganan ${params.months} Bulan`,
      createdAt: now.toISOString(),
      expiresAt: expiryDateStr,
      isClaimed: false,
      createdByEmail: params.createdByEmail,
    });
  }

  const updated = [...newVouchers, ...existing];
  saveVouchers(updated);
  return newVouchers;
}

export function deleteVoucher(voucherId: string): void {
  const vouchers = getVouchers().filter(v => v.id !== voucherId);
  saveVouchers(vouchers);
}

// --- Subscriptions Management ---
export function getUserSubscriptions(): UserSubscription[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SUBSCRIPTIONS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

export function saveUserSubscriptions(subs: UserSubscription[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SUBSCRIPTIONS, JSON.stringify(subs));
    syncBillingToCloud();
  } catch (err) {
    console.error('Failed to save user subscriptions', err);
  }
}

export function getUserSubscription(userEmail: string, userName?: string): UserSubscription {
  const subs = getUserSubscriptions();
  const lowerEmail = userEmail.trim().toLowerCase();
  let found = subs.find(s => s.userEmail.toLowerCase() === lowerEmail);

  if (!found) {
    // Default 14-day trial for new user
    const now = new Date();
    const trialEnd = new Date(now);
    trialEnd.setDate(trialEnd.getDate() + 14);

    found = {
      userEmail: userEmail,
      userName: userName || userEmail,
      status: 'TRIAL',
      activeUntil: trialEnd.toISOString().split('T')[0],
      planName: 'Masa Percobaan (14 Hari)',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY_SUBSCRIPTIONS, JSON.stringify([...subs, found]));
    } catch (e) {
      console.warn('Failed to save default trial sub locally', e);
    }
  }

  return found;
}

export function isUserSubscriptionActive(userEmail?: string | null): boolean {
  if (!userEmail) return false;
  if (isDeveloperOrEditor(userEmail)) return true;

  const sub = getUserSubscription(userEmail);
  const today = new Date().toISOString().split('T')[0];
  return sub.activeUntil >= today;
}

export function updateUserSubscriptionDate(
  userEmail: string,
  newActiveUntil: string,
  planName?: string,
  userName?: string
): UserSubscription {
  const subs = getUserSubscriptions();
  const lowerEmail = userEmail.trim().toLowerCase();
  const now = new Date().toISOString();
  const today = now.split('T')[0];

  let updatedSub: UserSubscription | null = null;
  const updatedList = subs.map(s => {
    if (s.userEmail.toLowerCase() === lowerEmail) {
      updatedSub = {
        ...s,
        activeUntil: newActiveUntil,
        status: newActiveUntil >= today ? 'ACTIVE' : 'EXPIRED',
        planName: planName || s.planName || 'Langganan Bulanan',
        userName: userName || s.userName || s.userEmail,
        updatedAt: now,
      };
      return updatedSub;
    }
    return s;
  });

  if (!updatedSub) {
    updatedSub = {
      userEmail,
      userName: userName || userEmail,
      status: newActiveUntil >= today ? 'ACTIVE' : 'EXPIRED',
      activeUntil: newActiveUntil,
      planName: planName || 'Langganan Bulanan',
      createdAt: now,
      updatedAt: now,
    };
    updatedList.push(updatedSub);
  }

  saveUserSubscriptions(updatedList);
  return updatedSub;
}

// --- Claim Voucher Action ---
export function claimVoucherCode(code: string, userEmail: string, userName?: string): {
  success: boolean;
  message: string;
  voucher?: Voucher;
  newActiveUntil?: string;
} {
  const cleanCode = code.trim().toUpperCase();
  const vouchers = getVouchers();
  const voucherIndex = vouchers.findIndex(v => v.code === cleanCode);

  if (voucherIndex === -1) {
    return { success: false, message: 'Kode voucher tidak ditemukan atau salah.' };
  }

  const voucher = vouchers[voucherIndex];

  if (voucher.isClaimed) {
    return {
      success: false,
      message: `Voucher ini sudah pernah diklaim oleh ${voucher.claimedByEmail || 'pengguna lain'} pada ${voucher.claimedAt ? new Date(voucher.claimedAt).toLocaleDateString('id-ID') : 'sebelumnya'}.`,
    };
  }

  const todayStr = new Date().toISOString().split('T')[0];
  if (voucher.expiresAt && voucher.expiresAt < todayStr) {
    return {
      success: false,
      message: `Masa penukaran voucher ini telah kadaluarsa pada ${new Date(voucher.expiresAt).toLocaleDateString('id-ID')}.`,
    };
  }

  // Calculate extension
  const currentSub = getUserSubscription(userEmail, userName);
  let baseDate = new Date();
  if (currentSub.activeUntil && currentSub.activeUntil > todayStr) {
    baseDate = new Date(currentSub.activeUntil);
  }

  // Add months
  baseDate.setMonth(baseDate.getMonth() + voucher.months);
  const newActiveUntilStr = baseDate.toISOString().split('T')[0];

  // Mark voucher as claimed
  const nowIso = new Date().toISOString();
  vouchers[voucherIndex] = {
    ...voucher,
    isClaimed: true,
    claimedByEmail: userEmail,
    claimedAt: nowIso,
  };
  saveVouchers(vouchers);

  // Update user subscription
  updateUserSubscriptionDate(
    userEmail,
    newActiveUntilStr,
    `Paket Voucher ${voucher.months} Bulan`,
    userName
  );

  // Update subscription active date on all databases owned by this user
  try {
    const allDbs = loadDatabases();
    const lowerEmail = userEmail.trim().toLowerCase();
    const updatedDbs = allDbs.map((d) => {
      if (d.ownerId?.toLowerCase() === lowerEmail || d.ownerName?.toLowerCase() === lowerEmail) {
        return {
          ...d,
          subscriptionActiveUntil: newActiveUntilStr,
          subscriptionStatus: 'ACTIVE' as const,
          updatedAt: new Date().toISOString(),
        };
      }
      return d;
    });
    saveDatabases(updatedDbs);
  } catch (err) {
    console.warn('Failed to update DB subscription dates on voucher claim:', err);
  }

  // Create automatic invoice entry (PAID)
  createInvoice({
    userEmail,
    userName: userName || userEmail,
    periodMonths: voucher.months,
    amount: 0,
    status: 'PAID',
    paymentMethod: `Voucher (${voucher.code})`,
    notes: `Aktivasi otomatis via Voucher ${voucher.code} (${voucher.description})`,
  });

  return {
    success: true,
    message: `Berhasil! Masa aktif langganan Anda bertambah ${voucher.months} bulan sampai dengan ${new Date(newActiveUntilStr).toLocaleDateString('id-ID')}.`,
    voucher: vouchers[voucherIndex],
    newActiveUntil: newActiveUntilStr,
  };
}

// --- Invoices Management ---
export function getInvoices(): SubscriptionInvoice[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_INVOICES);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

export function saveInvoices(invoices: SubscriptionInvoice[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_INVOICES, JSON.stringify(invoices));
    syncBillingToCloud();
  } catch (err) {
    console.error('Failed to save invoices', err);
  }
}

export function createInvoice(params: {
  userEmail: string;
  userName?: string;
  periodMonths: number;
  amount: number;
  status?: 'PAID' | 'UNPAID';
  paymentMethod?: string;
  dueDateDays?: number;
  notes?: string;
}): SubscriptionInvoice {
  const invoices = getInvoices();
  const now = new Date();

  const dueDate = new Date(now);
  dueDate.setDate(dueDate.getDate() + (params.dueDateDays || 7));

  const invNumber = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(invoices.length + 1).padStart(3, '0')}`;

  const newInvoice: SubscriptionInvoice = {
    id: invNumber,
    userEmail: params.userEmail,
    userName: params.userName || params.userEmail,
    periodMonths: params.periodMonths,
    amount: params.amount,
    status: params.status || 'UNPAID',
    issueDate: now.toISOString().split('T')[0],
    dueDate: dueDate.toISOString().split('T')[0],
    paidDate: params.status === 'PAID' ? now.toISOString().split('T')[0] : undefined,
    paymentMethod: params.paymentMethod || 'Transfer Bank / QRIS',
    notes: params.notes || `Tagihan Langganan Aplikasi ${params.periodMonths} Bulan`,
  };

  saveInvoices([newInvoice, ...invoices]);
  return newInvoice;
}

export function markInvoicePaid(invoiceId: string, paymentMethod?: string): void {
  const invoices = getInvoices();
  const inv = invoices.find(i => i.id === invoiceId);
  if (!inv) return;

  const todayStr = new Date().toISOString().split('T')[0];
  const updatedInvoices = invoices.map(i => {
    if (i.id === invoiceId) {
      return {
        ...i,
        status: 'PAID' as const,
        paidDate: todayStr,
        paymentMethod: paymentMethod || i.paymentMethod || 'Transfer Bank',
      };
    }
    return i;
  });

  saveInvoices(updatedInvoices);

  // Auto extend user subscription date
  const currentSub = getUserSubscription(inv.userEmail, inv.userName);
  let baseDate = new Date();
  if (currentSub.activeUntil && currentSub.activeUntil > todayStr) {
    baseDate = new Date(currentSub.activeUntil);
  }
  baseDate.setMonth(baseDate.getMonth() + inv.periodMonths);
  const newUntil = baseDate.toISOString().split('T')[0];

  updateUserSubscriptionDate(
    inv.userEmail,
    newUntil,
    `Langganan ${inv.periodMonths} Bulan`,
    inv.userName
  );
}

export function deleteInvoice(invoiceId: string): void {
  const invoices = getInvoices().filter(i => i.id !== invoiceId);
  saveInvoices(invoices);
}

// --- Self Service Billing & Monthly Voucher Helper ---
export function createSelfServiceBillingAndVoucher(params: {
  userEmail: string;
  userName?: string;
  months: number;
  pricePerMonth: number;
  autoClaimVoucher?: boolean;
}): {
  invoice: SubscriptionInvoice;
  voucher?: Voucher;
  claimResult?: ReturnType<typeof claimVoucherCode>;
} {
  const amount = params.months * params.pricePerMonth;
  const isFreePlan = amount === 0;

  // 1. Create Invoice
  const invoice = createInvoice({
    userEmail: params.userEmail,
    userName: params.userName,
    periodMonths: params.months,
    amount,
    status: isFreePlan ? 'PAID' : 'UNPAID',
    paymentMethod: isFreePlan ? 'Voucher Gratis Bulanan (Rp 0)' : 'Transfer Bank / QRIS',
    notes: isFreePlan
      ? `Tagihan Mandiri & Klaim Voucher Gratis ${params.months} Bulan`
      : `Tagihan Mandiri Langganan ${params.months} Bulan (Rp ${amount.toLocaleString('id-ID')})`,
  });

  // 2. Automatically generate bonus voucher code
  const generatedVouchers = createVouchers({
    count: 1,
    months: params.months,
    description: isFreePlan
      ? `Bonus Voucher Gratis Bulanan (${params.userEmail})`
      : `Bonus Voucher Billing ${invoice.id}`,
    expiresAtDays: 60,
    createdByEmail: params.userEmail,
  });

  const bonusVoucher = generatedVouchers[0];

  // 3. Auto claim if requested or free plan
  let claimResult = undefined;
  if (params.autoClaimVoucher || isFreePlan) {
    claimResult = claimVoucherCode(bonusVoucher.code, params.userEmail, params.userName);
  }

  return {
    invoice,
    voucher: bonusVoucher,
    claimResult,
  };
}

// --- Realtime Firestore Cloud Sync for Billing System ---
let lastBillingSyncHash = '';
let isSyncingBilling = false;
let lastSyncTime = 0;

export async function syncBillingToCloud(): Promise<void> {
  const now = Date.now();
  // Throttle writes to cloud max once every 10 seconds
  if (now - lastSyncTime < 10000 || isSyncingBilling) {
    return;
  }

  try {
    const vouchers = getVouchers();
    const subscriptions = getUserSubscriptions();
    const invoices = getInvoices();
    const editors = getEditorEmails();

    const currentHash = JSON.stringify({ vouchers, subscriptions, invoices, editors });
    if (currentHash === lastBillingSyncHash) {
      return; // No change in data
    }

    isSyncingBilling = true;
    const docRef = doc(db, BILLING_FIRESTORE_COLLECTION, BILLING_FIRESTORE_DOC);

    const payload = sanitizeForFirestore({
      vouchers,
      subscriptions,
      invoices,
      editors,
      updatedAt: new Date().toISOString(),
    });

    await setDoc(docRef, payload, { merge: true });

    lastBillingSyncHash = currentHash;
    lastSyncTime = Date.now();
  } catch (err: any) {
    if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded')) {
      console.warn('Firestore quota exceeded for billing sync. Falling back to local storage.');
    } else {
      console.warn('Billing cloud sync warning:', err);
    }
  } finally {
    isSyncingBilling = false;
  }
}

export function subscribeCloudBillingData(onUpdate: () => void): () => void {
  const docRef = doc(db, BILLING_FIRESTORE_COLLECTION, BILLING_FIRESTORE_DOC);
  return onSnapshot(
    docRef,
    (snapshot) => {
      try {
        if (snapshot.exists()) {
          const data = snapshot.data();
          let hasChanged = false;

          if (data.vouchers) {
            const raw = JSON.stringify(data.vouchers);
            if (localStorage.getItem(STORAGE_KEY_VOUCHERS) !== raw) {
              localStorage.setItem(STORAGE_KEY_VOUCHERS, raw);
              hasChanged = true;
            }
          }
          if (data.subscriptions) {
            const raw = JSON.stringify(data.subscriptions);
            if (localStorage.getItem(STORAGE_KEY_SUBSCRIPTIONS) !== raw) {
              localStorage.setItem(STORAGE_KEY_SUBSCRIPTIONS, raw);
              hasChanged = true;
            }
          }
          if (data.invoices) {
            const raw = JSON.stringify(data.invoices);
            if (localStorage.getItem(STORAGE_KEY_INVOICES) !== raw) {
              localStorage.setItem(STORAGE_KEY_INVOICES, raw);
              hasChanged = true;
            }
          }
          if (data.editors) {
            const raw = JSON.stringify(data.editors);
            if (localStorage.getItem(STORAGE_KEY_EDITORS) !== raw) {
              localStorage.setItem(STORAGE_KEY_EDITORS, raw);
              hasChanged = true;
            }
          }

          if (hasChanged) {
            onUpdate();
          }
        }
      } catch (err) {
        console.warn('Error applying cloud billing snapshot:', err);
      }
    },
    (err: any) => {
      if (err?.code === 'resource-exhausted' || err?.message?.includes('Quota limit exceeded')) {
        console.warn('Firestore quota reached on billing listener. Local data will be used.');
      } else {
        console.warn('Billing listener warning:', err);
      }
    }
  );
}
