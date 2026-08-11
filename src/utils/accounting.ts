import {
  Account,
  AccountBalance,
  JournalLine,
  PostedJournalEntry,
  Transaction,
  TransactionType,
} from '../types';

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

export function calculateAccountBalances(
  accounts: Account[],
  transactions: Transaction[],
  startDate?: string,
  endDate?: string
): Map<string, AccountBalance> {
  const balanceMap = new Map<string, AccountBalance>();

  // Initialize
  accounts.forEach((acc) => {
    balanceMap.set(acc.id, {
      accountId: acc.id,
      accountCode: acc.code,
      accountName: acc.name,
      category: acc.category,
      normalBalance: acc.normalBalance,
      initialBalance: acc.initialBalance,
      totalDebit: 0,
      totalCredit: 0,
      endingBalance: 0,
    });
  });

  transactions.forEach((trx) => {
    if (endDate && trx.date > endDate) return;

    const journal = getPostedJournal(trx);
    const isPrior = startDate ? trx.date < startDate : false;

    journal.lines.forEach((line) => {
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

  // Calculate ending balance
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
  endDate?: string
): { openingBalance: number; entries: GeneralLedgerEntry[]; endingBalance: number } {
  // 1. Calculate opening balance up to startDate
  let openingBalance = account.initialBalance;

  const previousTrx = transactions.filter((trx) => {
    if (startDate && trx.date < startDate) return true;
    return false;
  });

  previousTrx.forEach((trx) => {
    const journal = getPostedJournal(trx);
    journal.lines.forEach((line) => {
      if (line.accountId === account.id) {
        if (account.normalBalance === 'DEBIT') {
          openingBalance += line.debit - line.credit;
        } else {
          openingBalance += line.credit - line.debit;
        }
      }
    });
  });

  // 2. Process current period entries sorted by date and transaction number
  const periodTrx = transactions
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
    journal.lines.forEach((line) => {
      if (line.accountId === account.id) {
        if (account.normalBalance === 'DEBIT') {
          currentRunning += line.debit - line.credit;
        } else {
          currentRunning += line.credit - line.debit;
        }

        entries.push({
          transactionId: trx.id,
          transactionNo: trx.transactionNo,
          date: trx.date,
          description: line.memo || trx.description,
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

  const revenueAccounts: { account: Account; amount: number }[] = [];
  let totalRevenue = 0;

  const expenseAccounts: { account: Account; amount: number }[] = [];
  let totalExpense = 0;

  accounts.forEach((acc) => {
    const bal = balanceMap.get(acc.id);
    if (!bal) return;

    if (acc.category === 'PENDAPATAN') {
      // Income is net credit
      const netAmount = bal.totalCredit - bal.totalDebit + acc.initialBalance;
      revenueAccounts.push({ account: acc, amount: netAmount });
      totalRevenue += netAmount;
    } else if (acc.category === 'BEBAN') {
      // Expense is net debit
      const netAmount = bal.totalDebit - bal.totalCredit + acc.initialBalance;
      expenseAccounts.push({ account: acc, amount: netAmount });
      totalExpense += netAmount;
    }
  });

  const netProfit = totalRevenue - totalExpense;

  return {
    revenueAccounts,
    totalRevenue,
    expenseAccounts,
    totalExpense,
    netProfit,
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

  accounts.forEach((acc) => {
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

  const assetAccounts: { account: Account; amount: number; isNonNormal: boolean }[] = [];
  let totalAssets = 0;

  const liabilityAccounts: { account: Account; amount: number; isNonNormal: boolean }[] = [];
  let totalLiabilities = 0;

  const equityAccounts: { account: Account; amount: number; isNonNormal: boolean }[] = [];
  let totalEquityFromAccounts = 0;

  accounts.forEach((acc) => {
    const bal = balanceMap.get(acc.id);
    if (!bal) return;

    if (acc.category === 'ASET') {
      // Asset normal DEBIT
      const amount = acc.normalBalance === 'DEBIT' ? bal.endingBalance : -bal.endingBalance;
      assetAccounts.push({ account: acc, amount, isNonNormal: amount < 0 });
      totalAssets += amount;
    } else if (acc.category === 'KEWAJIBAN') {
      // Liability normal KREDIT
      const amount = acc.normalBalance === 'KREDIT' ? bal.endingBalance : -bal.endingBalance;
      liabilityAccounts.push({ account: acc, amount, isNonNormal: amount < 0 });
      totalLiabilities += amount;
    } else if (acc.category === 'EKUITAS') {
      // Equity normal KREDIT (except Prive which is DEBIT)
      const amount = acc.normalBalance === 'KREDIT' ? bal.endingBalance : -bal.endingBalance;
      equityAccounts.push({ account: acc, amount, isNonNormal: amount < 0 });
      totalEquityFromAccounts += amount;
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
    assetAccounts,
    totalAssets,
    liabilityAccounts,
    totalLiabilities,
    equityAccounts,
    totalEquityFromAccounts,
    netProfit,
    endingEquity,
    totalLiabilitiesAndEquity,
    isBalanced,
    difference: totalAssets - totalLiabilitiesAndEquity,
  };
}
