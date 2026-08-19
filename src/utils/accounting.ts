import {
  Account,
  AccountBalance,
  AccountCategory,
  AccountSubcategory,
  JournalLine,
  PostedJournalEntry,
  Transaction,
  TransactionType,
} from '../types';

export const PSAK_SUBCATEGORIES: {
  id: AccountSubcategory;
  label: string;
  category: AccountCategory;
  group: 'NERACA' | 'LABA_RUGI';
  order: number;
}[] = [
  // 1. Aset Lancar
  { id: 'ASET_LANCAR', label: 'Aset Lancar', category: 'ASET', group: 'NERACA', order: 1 },
  // 2. Aset Tetap
  { id: 'ASET_TETAP', label: 'Aset Tetap & Tidak Lancar', category: 'ASET', group: 'NERACA', order: 2 },
  // 3. Utang Lancar
  { id: 'UTANG_LANCAR', label: 'Utang Lancar (Kewajiban Jangka Pendek)', category: 'KEWAJIBAN', group: 'NERACA', order: 3 },
  // 4. Utang Jangka Panjang
  { id: 'UTANG_JANGKA_PANJANG', label: 'Utang Jangka Panjang', category: 'KEWAJIBAN', group: 'NERACA', order: 4 },
  // 5. Modal
  { id: 'MODAL', label: 'Ekuitas / Modal', category: 'EKUITAS', group: 'NERACA', order: 5 },
  // 6. Pendapatan
  { id: 'PENDAPATAN', label: 'Pendapatan Usaha / Operasional', category: 'PENDAPATAN', group: 'LABA_RUGI', order: 6 },
  // 7. HPP
  { id: 'HPP', label: 'Harga Pokok Penjualan (HPP)', category: 'BEBAN', group: 'LABA_RUGI', order: 7 },
  // 8. Beban
  { id: 'BEBAN', label: 'Beban Operasional / Usaha', category: 'BEBAN', group: 'LABA_RUGI', order: 8 },
  // 9. Pendapatan Lainnya
  { id: 'PENDAPATAN_LAINNYA', label: 'Pendapatan Lain-lain (Non-Operasional)', category: 'PENDAPATAN', group: 'LABA_RUGI', order: 9 },
  // 10. Beban Lainnya
  { id: 'BEBAN_LAINNYA', label: 'Beban Lain-lain (Non-Operasional)', category: 'BEBAN', group: 'LABA_RUGI', order: 10 },
];

export function getAccountSubcategory(acc: Account): AccountSubcategory {
  if (acc.subcategory) return acc.subcategory;

  const rawCode = (acc.code || '').toLowerCase().trim();
  const codeDigits = (acc.code || '').replace(/\D/g, '');
  const name = (acc.name || '').toLowerCase().trim();

  switch (acc.category) {
    case 'ASET': {
      // Fixed / Non-current Asset
      if (
        rawCode.startsWith('1-2') ||
        rawCode.startsWith('1-3') ||
        rawCode.startsWith('12') ||
        rawCode.startsWith('13') ||
        codeDigits.startsWith('12') ||
        codeDigits.startsWith('13') ||
        name.includes('tetap') ||
        name.includes('peralatan') ||
        name.includes('mesin') ||
        name.includes('kendaraan') ||
        name.includes('gedung') ||
        name.includes('bangunan') ||
        name.includes('tanah') ||
        name.includes('akum') ||
        name.includes('penyusutan') ||
        name.includes('amortisasi') ||
        name.includes('inventaris') ||
        name.includes('tidak lancar')
      ) {
        return 'ASET_TETAP';
      }
      return 'ASET_LANCAR';
    }

    case 'KEWAJIBAN': {
      // Long-term liability
      if (
        rawCode.startsWith('2-2') ||
        rawCode.startsWith('2-3') ||
        rawCode.startsWith('22') ||
        rawCode.startsWith('23') ||
        codeDigits.startsWith('22') ||
        codeDigits.startsWith('23') ||
        name.includes('jangka panjang') ||
        name.includes('bank jangka panjang') ||
        name.includes('obligasi') ||
        name.includes('hipotek') ||
        name.includes('leasing')
      ) {
        return 'UTANG_JANGKA_PANJANG';
      }
      return 'UTANG_LANCAR';
    }

    case 'EKUITAS': {
      return 'MODAL';
    }

    case 'PENDAPATAN': {
      // Other / Non-operating revenue (e.g. 7-xxxx, bunga, jasa giro, basil)
      if (
        rawCode.startsWith('7') ||
        rawCode.startsWith('8') ||
        codeDigits.startsWith('7') ||
        codeDigits.startsWith('8') ||
        name.includes('basil') ||
        name.includes('bunga') ||
        name.includes('jasa giro') ||
        name.includes('laba penjualan') ||
        name.includes('dividen') ||
        name.includes('keuntungan') ||
        name.includes('non operasional') ||
        name.includes('luar usaha')
      ) {
        return 'PENDAPATAN_LAINNYA';
      }
      return 'PENDAPATAN';
    }

    case 'BEBAN': {
      // 1. COGS / HPP
      if (
        rawCode.startsWith('5-0001') ||
        rawCode === '5-0001' ||
        (rawCode.startsWith('5-1') && (name.includes('pokok') || name.includes('hpp'))) ||
        name.includes('hpp') ||
        name.includes('harga pokok') ||
        name.includes('pokok penjualan') ||
        name.includes('beban pokok') ||
        name.includes('biaya pokok') ||
        name.includes('pembelian barang dagang')
      ) {
        return 'HPP';
      }

      // 2. Other / Non-operating expense (e.g. 6-xxxx, admin bank, pajak bunga)
      if (
        rawCode.startsWith('6') ||
        rawCode.startsWith('8') ||
        rawCode.startsWith('9') ||
        codeDigits.startsWith('6') ||
        codeDigits.startsWith('8') ||
        codeDigits.startsWith('9') ||
        name.includes('admin bank') ||
        name.includes('administrasi bank') ||
        name.includes('pajak basil') ||
        name.includes('pajak bunga') ||
        name.includes('non operasional') ||
        name.includes('rugi') ||
        name.includes('kerugian') ||
        name.includes('denda') ||
        name.includes('luar usaha')
      ) {
        return 'BEBAN_LAINNYA';
      }

      return 'BEBAN';
    }

    default:
      return 'ASET_LANCAR';
  }
}

export function getAccountOpeningBalance(acc: Account, transactions: Transaction[]): number {
  if (acc.initialBalance > 0) return acc.initialBalance;
  const saTrx = transactions.find((t) => t.id === `trx-sa-${acc.id}`);
  if (saTrx && saTrx.journalLines) {
    const line = saTrx.journalLines.find((l) => l.accountId === acc.id);
    if (line) {
      return line.debit > 0 ? line.debit : line.credit;
    }
  }
  return 0;
}

export function syncOpeningBalanceTransaction(
  targetAccount: Account,
  inputOpeningBalance: number,
  allAccounts: Account[],
  currentTransactions: Transaction[]
): { updatedAccounts: Account[]; updatedTransactions: Transaction[] } {
  // 1. Find Modal / Equity Account
  const modalAcc =
    allAccounts.find(
      (a) => a.code === '3-1001' || a.code.startsWith('3-1001') || a.name.toLowerCase().includes('modal')
    ) || allAccounts.find((a) => a.category === 'EKUITAS');

  const trxId = `trx-sa-${targetAccount.id}`;
  const filteredTransactions = currentTransactions.filter((t) => t.id !== trxId);

  // If the target is the modal account itself, store its initialBalance directly
  if (!modalAcc || targetAccount.id === modalAcc.id) {
    const updatedAccs = allAccounts.map((a) =>
      a.id === targetAccount.id ? { ...targetAccount, initialBalance: inputOpeningBalance } : a
    );
    return {
      updatedAccounts: updatedAccs,
      updatedTransactions: filteredTransactions,
    };
  }

  if (inputOpeningBalance > 0) {
    const now = new Date().toISOString();
    const isDebitNormal = targetAccount.normalBalance === 'DEBIT';

    const openingTrx: Transaction = {
      id: trxId,
      transactionNo: `JU-SA-${targetAccount.code}`,
      date: '2026-08-01',
      type: 'JURNAL_UMUM',
      description: `Postingan Saldo Awal Akun ${targetAccount.code} - ${targetAccount.name} (Dilawankan ke Modal Pemilik)`,
      journalLines: isDebitNormal
        ? [
            {
              id: `line-sa-1-${targetAccount.id}`,
              accountId: targetAccount.id,
              debit: inputOpeningBalance,
              credit: 0,
              memo: `Saldo Awal ${targetAccount.name}`,
            },
            {
              id: `line-sa-2-${targetAccount.id}`,
              accountId: modalAcc.id,
              debit: 0,
              credit: inputOpeningBalance,
              memo: `Penyeimbang Saldo Awal Akun ${targetAccount.name}`,
            },
          ]
        : [
            {
              id: `line-sa-1-${targetAccount.id}`,
              accountId: modalAcc.id,
              debit: inputOpeningBalance,
              credit: 0,
              memo: `Penyeimbang Saldo Awal Akun ${targetAccount.name}`,
            },
            {
              id: `line-sa-2-${targetAccount.id}`,
              accountId: targetAccount.id,
              debit: 0,
              credit: inputOpeningBalance,
              memo: `Saldo Awal ${targetAccount.name}`,
            },
          ],
      createdAt: now,
      updatedAt: now,
    };

    // Store targetAccount initialBalance as 0 because the auto-journal holds the balance
    const updatedAccs = allAccounts.map((a) =>
      a.id === targetAccount.id ? { ...targetAccount, initialBalance: 0 } : a
    );

    return {
      updatedAccounts: updatedAccs,
      updatedTransactions: [openingTrx, ...filteredTransactions],
    };
  } else {
    // If opening balance is 0, ensure account.initialBalance is 0 and auto-journal is removed
    const updatedAccs = allAccounts.map((a) =>
      a.id === targetAccount.id ? { ...targetAccount, initialBalance: 0 } : a
    );
    return {
      updatedAccounts: updatedAccs,
      updatedTransactions: filteredTransactions,
    };
  }
}

export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const formatted = Math.abs(amount).toLocaleString('id-ID', {
    maximumFractionDigits: 0,
  });
  return `${isNegative ? '- Rp ' : 'Rp '}${formatted}`;
}

export function getPostedJournal(transaction: Transaction): PostedJournalEntry {
  const lines: JournalLine[] = [];

  if (transaction.type === 'KAS_MASUK') {
    const mainAccId = transaction.mainAccountId || '';
    let totalAmount = 0;

    if (transaction.allocations && transaction.allocations.length > 0) {
      transaction.allocations.forEach((alloc) => {
        totalAmount += alloc.amount;
        lines.push({
          id: `line-${alloc.id}`,
          accountId: alloc.accountId,
          debit: 0,
          credit: alloc.amount,
          memo: alloc.description || transaction.description,
        });
      });
    }

    // Debit Kas/Bank Penerima
    lines.unshift({
      id: `line-main-${transaction.id}`,
      accountId: mainAccId,
      debit: totalAmount,
      credit: 0,
      memo: transaction.description,
    });
  } else if (transaction.type === 'KAS_KELUAR') {
    const mainAccId = transaction.mainAccountId || '';
    let totalAmount = 0;

    if (transaction.allocations && transaction.allocations.length > 0) {
      transaction.allocations.forEach((alloc) => {
        totalAmount += alloc.amount;
        lines.push({
          id: `line-${alloc.id}`,
          accountId: alloc.accountId,
          debit: alloc.amount,
          credit: 0,
          memo: alloc.description || transaction.description,
        });
      });
    }

    // Credit Kas/Bank Sumber
    lines.push({
      id: `line-main-${transaction.id}`,
      accountId: mainAccId,
      debit: 0,
      credit: totalAmount,
      memo: transaction.description,
    });
  } else if (transaction.type === 'TRANSFER') {
    const transferAmt = transaction.transferAmount || 0;
    const adminAmt = transaction.adminFeeAmount || 0;

    // Debit Kas/Bank Tujuan
    if (transaction.toAccountId) {
      lines.push({
        id: `line-to-${transaction.id}`,
        accountId: transaction.toAccountId,
        debit: transferAmt,
        credit: 0,
        memo: `Transfer Masuk: ${transaction.description}`,
      });
    }

    // Debit Beban Admin Bank jika ada
    if (adminAmt > 0 && transaction.adminFeeAccountId) {
      lines.push({
        id: `line-admin-${transaction.id}`,
        accountId: transaction.adminFeeAccountId,
        debit: adminAmt,
        credit: 0,
        memo: `Biaya Admin Transfer: ${transaction.description}`,
      });
    }

    // Credit Kas/Bank Asal (Total Transfer + Admin Fee)
    if (transaction.fromAccountId) {
      lines.push({
        id: `line-from-${transaction.id}`,
        accountId: transaction.fromAccountId,
        debit: 0,
        credit: transferAmt + adminAmt,
        memo: `Transfer Keluar: ${transaction.description}`,
      });
    }
  } else if (transaction.type === 'JURNAL_UMUM') {
    if (transaction.journalLines && transaction.journalLines.length > 0) {
      lines.push(...transaction.journalLines);
    }
  }

  return {
    transactionId: transaction.id,
    transactionNo: transaction.transactionNo,
    date: transaction.date,
    description: transaction.description,
    type: transaction.type,
    lines,
  };
}

// Helper function to find all descendant child account IDs (leaves) of a parent code
export function getDescendantAccountIds(parentCode: string, accounts: Account[]): string[] {
  const cleanParent = parentCode ? parentCode.trim().toLowerCase() : '';
  if (!cleanParent) return [];

  const childIds: string[] = [];
  (accounts || []).forEach((acc) => {
    if (acc.isHeader) return; // Only aggregate transactional leaf accounts
    const accParent = acc.parentCode ? acc.parentCode.trim().toLowerCase() : '';
    const accCode = acc.code ? acc.code.trim().toLowerCase() : '';

    const matchesParentCode = accParent === cleanParent;
    let matchesPrefix = false;
    if (!accParent && cleanParent.length >= 3) {
      // e.g. parent 1-1100 -> prefix 1-11; parent 1-2000 -> prefix 1-2
      const prefix = cleanParent.replace(/0+$/, '');
      if (prefix && prefix !== cleanParent && accCode.startsWith(prefix) && accCode !== cleanParent) {
        matchesPrefix = true;
      }
    }
    if (matchesParentCode || matchesPrefix) {
      childIds.push(acc.id);
    }
  });
  return childIds;
}

export function calculateAccountBalances(
  accounts: Account[],
  transactions: Transaction[],
  startDate?: string,
  endDate?: string
): Map<string, AccountBalance> {
  const balanceMap = new Map<string, AccountBalance>();

  // Initialize all accounts with zero / initial balances
  (accounts || []).forEach((acc) => {
    balanceMap.set(acc.id, {
      accountId: acc.id,
      accountCode: acc.code,
      accountName: acc.name,
      category: acc.category,
      normalBalance: acc.normalBalance,
      initialBalance: acc.initialBalance || 0,
      totalDebit: 0,
      totalCredit: 0,
      endingBalance: 0,
    });
  });

  // Accumulate transaction journal postings (into transactional / non-header accounts)
  (transactions || []).forEach((trx) => {
    if (endDate && trx.date > endDate) return;

    const journal = getPostedJournal(trx);
    const isPrior = startDate ? trx.date < startDate : false;

    (journal?.lines || []).forEach((line) => {
      const accBal = balanceMap.get(line.accountId);
      if (!accBal) return;

      if (isPrior) {
        // Prior to startDate: accumulate into initial balance for Real Accounts (ASET, KEWAJIBAN, EKUITAS)
        if (
          accBal.category === 'ASET' ||
          accBal.category === 'KEWAJIBAN' ||
          accBal.category === 'EKUITAS'
        ) {
          if (accBal.normalBalance === 'DEBIT') {
            accBal.initialBalance += line.debit - line.credit;
          } else {
            accBal.initialBalance += line.credit - line.debit;
          }
        }
      } else {
        // Between startDate and endDate: accumulate into period debit/credit
        accBal.totalDebit += line.debit;
        accBal.totalCredit += line.credit;
      }
    });
  });

  // Calculate ending balance for direct/transactional accounts first
  balanceMap.forEach((accBal) => {
    if (startDate && (accBal.category === 'PENDAPATAN' || accBal.category === 'BEBAN')) {
      accBal.initialBalance = 0;
    }

    if (accBal.normalBalance === 'DEBIT') {
      accBal.endingBalance = accBal.initialBalance + accBal.totalDebit - accBal.totalCredit;
    } else {
      accBal.endingBalance = accBal.initialBalance + accBal.totalCredit - accBal.totalDebit;
    }
  });

  // Hierarchical roll-up aggregation: Sum child accounts into their parent / header accounts
  const headerAccounts = (accounts || []).filter((acc) => acc.isHeader === true);

  if (headerAccounts.length > 0) {
    headerAccounts.forEach((headerAcc) => {
      const headerBal = balanceMap.get(headerAcc.id);
      if (!headerBal) return;

      const childIds = getDescendantAccountIds(headerAcc.code, accounts || []);
      if (childIds.length > 0) {
        let aggInitialBalance = 0;
        let aggTotalDebit = 0;
        let aggTotalCredit = 0;
        let aggEndingBalance = 0;

        childIds.forEach((childId) => {
          const childBal = balanceMap.get(childId);
          const childAcc = (accounts || []).find((a) => a.id === childId);
          if (childBal && childAcc) {
            aggInitialBalance += childBal.initialBalance;
            aggTotalDebit += childBal.totalDebit;
            aggTotalCredit += childBal.totalCredit;

            // Align ending balance normal signs
            if (headerAcc.normalBalance === childAcc.normalBalance) {
              aggEndingBalance += childBal.endingBalance;
            } else {
              aggEndingBalance -= childBal.endingBalance;
            }
          }
        });

        headerBal.initialBalance = aggInitialBalance;
        headerBal.totalDebit = aggTotalDebit;
        headerBal.totalCredit = aggTotalCredit;
        headerBal.endingBalance = aggEndingBalance;
      }
    });
  }

  return balanceMap;
}

export interface GeneralLedgerEntry {
  transactionId: string;
  transactionNo: string;
  date: string;
  description: string;
  type: TransactionType;
  debit: number;
  credit: number;
  runningBalance: number;
}

export function getGeneralLedger(
  account: Account,
  transactions: Transaction[],
  startDate?: string,
  endDate?: string,
  allAccounts?: Account[]
): { openingBalance: number; entries: GeneralLedgerEntry[]; endingBalance: number } {
  // If account isHeader, aggregate movements from all its child accounts
  const childAccountIds = account.isHeader && allAccounts
    ? getDescendantAccountIds(account.code, allAccounts)
    : [account.id];

  const targetAccountIds = new Set<string>(childAccountIds.length > 0 ? childAccountIds : [account.id]);
  const accountMap = new Map((allAccounts || [account]).map((a) => [a.id, a]));

  // 1. Calculate opening balance up to startDate
  let openingBalance = account.initialBalance || 0;
  if (account.isHeader) {
    openingBalance = 0;
    targetAccountIds.forEach((accId) => {
      const acc = accountMap.get(accId);
      if (!acc) return;
      openingBalance += acc.initialBalance || 0;
    });
  }

  const previousTrx = (transactions || []).filter((trx) => {
    if (startDate && trx.date < startDate) return true;
    return false;
  });

  previousTrx.forEach((trx) => {
    const journal = getPostedJournal(trx);
    (journal?.lines || []).forEach((line) => {
      if (targetAccountIds.has(line.accountId)) {
        if (account.normalBalance === 'DEBIT') {
          openingBalance += line.debit - line.credit;
        } else {
          openingBalance += line.credit - line.debit;
        }
      }
    });
  });

  // 2. Process current period entries sorted by date and transaction number
  const periodTrx = (transactions || [])
    .filter((trx) => {
      if (startDate && trx.date < startDate) return false;
      if (endDate && trx.date > endDate) return false;
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.transactionNo.localeCompare(b.transactionNo));

  let currentRunning = openingBalance;
  const entries: GeneralLedgerEntry[] = [];

  periodTrx.forEach((trx) => {
    const journal = getPostedJournal(trx);
    (journal?.lines || []).forEach((line) => {
      if (targetAccountIds.has(line.accountId)) {
        const lineAcc = accountMap.get(line.accountId) || account;
        if (account.normalBalance === 'DEBIT') {
          currentRunning += line.debit - line.credit;
        } else {
          currentRunning += line.credit - line.debit;
        }

        const prefix = account.isHeader && lineAcc.id !== account.id ? `[${lineAcc.code}] ` : '';

        entries.push({
          transactionId: trx.id,
          transactionNo: trx.transactionNo,
          date: trx.date,
          description: `${prefix}${line.memo || trx.description}`,
          type: trx.type,
          debit: line.debit,
          credit: line.credit,
          runningBalance: currentRunning,
        });
      }
    });
  });

  return {
    openingBalance,
    entries,
    endingBalance: currentRunning,
  };
}

export function calculateIncomeStatement(
  accounts: Account[],
  transactions: Transaction[],
  startDate?: string,
  endDate?: string
) {
  const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);

  // Groupings conforming to PSAK norms
  const operatingRevenueAccounts: { account: Account; amount: number; isHeader?: boolean }[] = [];
  let totalOperatingRevenue = 0;

  const cogsAccounts: { account: Account; amount: number; isHeader?: boolean }[] = [];
  let totalCogs = 0;

  const operatingExpenseAccounts: { account: Account; amount: number; isHeader?: boolean }[] = [];
  let totalOperatingExpense = 0;

  const otherRevenueAccounts: { account: Account; amount: number; isHeader?: boolean }[] = [];
  let totalOtherRevenue = 0;

  const otherExpenseAccounts: { account: Account; amount: number; isHeader?: boolean }[] = [];
  let totalOtherExpense = 0;

  // Backward compatibility lists
  const revenueAccounts: { account: Account; amount: number; isHeader?: boolean }[] = [];
  let totalRevenue = 0;

  const expenseAccounts: { account: Account; amount: number; isHeader?: boolean }[] = [];
  let totalExpense = 0;

  const sortedAccounts = [...(accounts || [])].sort((a, b) => a.code.localeCompare(b.code));

  sortedAccounts.forEach((acc) => {
    const bal = balanceMap.get(acc.id);
    if (!bal) return;

    const subcat = getAccountSubcategory(acc);
    const isHeader = !!acc.isHeader;

    if (acc.category === 'PENDAPATAN') {
      // Income is net credit
      const netAmount = isHeader
        ? bal.endingBalance
        : bal.totalCredit - bal.totalDebit + (acc.initialBalance || 0);

      const item = { account: acc, amount: netAmount, isHeader };
      revenueAccounts.push(item);

      if (!isHeader) {
        totalRevenue += netAmount;
      }

      if (subcat === 'PENDAPATAN_LAINNYA') {
        otherRevenueAccounts.push(item);
        if (!isHeader) totalOtherRevenue += netAmount;
      } else {
        operatingRevenueAccounts.push(item);
        if (!isHeader) totalOperatingRevenue += netAmount;
      }
    } else if (acc.category === 'BEBAN') {
      // Expense is net debit
      const netAmount = isHeader
        ? bal.endingBalance
        : bal.totalDebit - bal.totalCredit + (acc.initialBalance || 0);

      const item = { account: acc, amount: netAmount, isHeader };
      expenseAccounts.push(item);

      if (!isHeader) {
        totalExpense += netAmount;
      }

      if (subcat === 'HPP') {
        cogsAccounts.push(item);
        if (!isHeader) totalCogs += netAmount;
      } else if (subcat === 'BEBAN_LAINNYA') {
        otherExpenseAccounts.push(item);
        if (!isHeader) totalOtherExpense += netAmount;
      } else {
        operatingExpenseAccounts.push(item);
        if (!isHeader) totalOperatingExpense += netAmount;
      }
    }
  });

  // Multistep calculation
  const grossProfit = totalOperatingRevenue - totalCogs;
  const operatingProfit = grossProfit - totalOperatingExpense;
  const netOtherIncomeExpense = totalOtherRevenue - totalOtherExpense;
  const netProfit = operatingProfit + netOtherIncomeExpense;

  return {
    // Detailed PSAK groups
    operatingRevenueAccounts,
    totalOperatingRevenue,
    cogsAccounts,
    totalCogs,
    grossProfit,
    operatingExpenseAccounts,
    totalOperatingExpense,
    operatingProfit,
    otherRevenueAccounts,
    totalOtherRevenue,
    otherExpenseAccounts,
    totalOtherExpense,
    netOtherIncomeExpense,
    netProfit,

    // Backward compatibility fields
    revenueAccounts,
    totalRevenue,
    expenseAccounts,
    totalExpense,
  };
}

export function calculateEquityStatement(
  accounts: Account[],
  transactions: Transaction[],
  startDate?: string,
  endDate?: string
) {
  const balanceMap = calculateAccountBalances(accounts, transactions, startDate, endDate);

  let initialCapital = 0;
  let capitalInsertions = 0;
  let totalPrive = 0;

  (accounts || []).forEach((acc) => {
    if (acc.isHeader) return; // Exclude header summary accounts from direct equity sum
    if (acc.category === 'EKUITAS') {
      const bal = balanceMap.get(acc.id);
      if (bal) {
        if (acc.normalBalance === 'KREDIT') {
          initialCapital += bal.initialBalance;
          capitalInsertions += Math.max(0, bal.totalCredit - bal.totalDebit);
        } else {
          totalPrive += Math.max(0, bal.totalDebit - bal.totalCredit);
        }
      }
    }
  });

  // Net Profit (Laba / Rugi Berjalan) for the period
  const incomeStmt = calculateIncomeStatement(accounts, transactions, startDate, endDate);
  const netProfit = incomeStmt.netProfit;

  // Modal Akhir
  const endingCapital = initialCapital + capitalInsertions + netProfit - totalPrive;

  return {
    initialCapital,
    capitalInsertions,
    netProfit,
    totalPrive,
    endingCapital,
  };
}

export function calculateBalanceSheet(
  accounts: Account[],
  transactions: Transaction[],
  asOfDate?: string
) {
  // Balance sheet up to asOfDate
  const balanceMap = calculateAccountBalances(accounts, transactions, undefined, asOfDate);

  // 1. Aset Lancar
  const currentAssetAccounts: { account: Account; amount: number; isNonNormal: boolean; isHeader?: boolean }[] = [];
  let totalCurrentAssets = 0;

  // 2. Aset Tetap & Tidak Lancar
  const fixedAssetAccounts: { account: Account; amount: number; isNonNormal: boolean; isHeader?: boolean }[] = [];
  let totalFixedAssets = 0;

  // All Assets
  const assetAccounts: { account: Account; amount: number; isNonNormal: boolean; isHeader?: boolean }[] = [];
  let totalAssets = 0;

  // 3. Utang Lancar (Kewajiban Jangka Pendek)
  const currentLiabilityAccounts: { account: Account; amount: number; isNonNormal: boolean; isHeader?: boolean }[] = [];
  let totalCurrentLiabilities = 0;

  // 4. Utang Jangka Panjang
  const longTermLiabilityAccounts: { account: Account; amount: number; isNonNormal: boolean; isHeader?: boolean }[] = [];
  let totalLongTermLiabilities = 0;

  // All Liabilities
  const liabilityAccounts: { account: Account; amount: number; isNonNormal: boolean; isHeader?: boolean }[] = [];
  let totalLiabilities = 0;

  // 5. Ekuitas (Modal)
  const equityAccounts: { account: Account; amount: number; isNonNormal: boolean; isHeader?: boolean }[] = [];
  let totalEquityFromAccounts = 0;

  const sortedAccounts = [...(accounts || [])].sort((a, b) => a.code.localeCompare(b.code));

  sortedAccounts.forEach((acc) => {
    const bal = balanceMap.get(acc.id);
    if (!bal) return;

    const subcat = getAccountSubcategory(acc);
    const isHeader = !!acc.isHeader;

    if (acc.category === 'ASET') {
      // Asset normal DEBIT
      const amount = acc.normalBalance === 'DEBIT' ? bal.endingBalance : -bal.endingBalance;
      const item = { account: acc, amount, isNonNormal: amount < 0, isHeader };
      assetAccounts.push(item);

      if (!isHeader) {
        totalAssets += amount;
      }

      if (subcat === 'ASET_TETAP') {
        fixedAssetAccounts.push(item);
        if (!isHeader) totalFixedAssets += amount;
      } else {
        currentAssetAccounts.push(item);
        if (!isHeader) totalCurrentAssets += amount;
      }
    } else if (acc.category === 'KEWAJIBAN') {
      // Liability normal KREDIT
      const amount = acc.normalBalance === 'KREDIT' ? bal.endingBalance : -bal.endingBalance;
      const item = { account: acc, amount, isNonNormal: amount < 0, isHeader };
      liabilityAccounts.push(item);

      if (!isHeader) {
        totalLiabilities += amount;
      }

      if (subcat === 'UTANG_JANGKA_PANJANG') {
        longTermLiabilityAccounts.push(item);
        if (!isHeader) totalLongTermLiabilities += amount;
      } else {
        currentLiabilityAccounts.push(item);
        if (!isHeader) totalCurrentLiabilities += amount;
      }
    } else if (acc.category === 'EKUITAS') {
      // Equity normal KREDIT (except Prive which is DEBIT)
      const amount = acc.normalBalance === 'KREDIT' ? bal.endingBalance : -bal.endingBalance;
      const item = { account: acc, amount, isNonNormal: amount < 0, isHeader };
      equityAccounts.push(item);

      if (!isHeader) {
        totalEquityFromAccounts += amount;
      }
    }
  });

  // Calculate Net Profit / Laba Berjalan up to asOfDate
  const incomeStmt = calculateIncomeStatement(accounts, transactions, undefined, asOfDate);
  const netProfit = incomeStmt.netProfit;

  // Total Ekuitas = Total Akun Ekuitas + Laba/Rugi Berjalan
  const endingEquity = totalEquityFromAccounts + netProfit;

  const totalLiabilitiesAndEquity = totalLiabilities + endingEquity;
  const isBalanced = Math.abs(totalAssets - totalLiabilitiesAndEquity) < 0.01;

  return {
    // Classified PSAK Assets
    currentAssetAccounts,
    totalCurrentAssets,
    fixedAssetAccounts,
    totalFixedAssets,
    assetAccounts,
    totalAssets,

    // Classified PSAK Liabilities
    currentLiabilityAccounts,
    totalCurrentLiabilities,
    longTermLiabilityAccounts,
    totalLongTermLiabilities,
    liabilityAccounts,
    totalLiabilities,

    // Equity
    equityAccounts,
    totalEquityFromAccounts,
    netProfit,
    endingEquity,

    // Total Passiva & Status
    totalLiabilitiesAndEquity,
    isBalanced,
    difference: totalAssets - totalLiabilitiesAndEquity,
  };
}
