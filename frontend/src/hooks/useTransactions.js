import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createTransactionRepository,
  getInitialStorageMode,
  saveStorageMode,
} from '../services/transactionStorage.js';
import {
  computeDashboardMetrics,
  getCustomerOutstandingBalance,
} from '../utils/transactionEngine.js';

export function useTransactions() {
  const [storageMode, setStorageMode] = useState(getInitialStorageMode);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState(null);

  const repository = useMemo(
    () => createTransactionRepository(storageMode),
    [storageMode]
  );

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setStorageError(null);
    try {
      const items = await repository.list();
      setTransactions(items);
    } catch (err) {
      setStorageError(err.message || 'Could not load transactions.');
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const switchStorageMode = useCallback((nextMode) => {
    saveStorageMode(nextMode);
    setStorageMode(nextMode);
  }, []);

  const addTransaction = useCallback(
    async (payload) => {
      setStorageError(null);
      const created = await repository.create(payload);
      setTransactions((prev) => {
        if (prev.some((t) => t.id === created.id)) return prev;
        return [created, ...prev];
      });
      return created;
    },
    [repository]
  );

  const deleteTransaction = useCallback(
    async (id) => {
      setStorageError(null);
      const updated = await repository.remove(id);
      setTransactions(updated);
    },
    [repository]
  );

  const settleCredit = useCallback(
    async (creditTx) => {
      setStorageError(null);
      const remaining = getCustomerOutstandingBalance(
        creditTx.customerName,
        transactions
      );
      const payAmount = Math.min(Number(creditTx.amount) || 0, remaining);
      if (payAmount <= 0) {
        throw new Error(
          `${creditTx.customerName || 'Customer'} has no remaining credit balance.`
        );
      }

      const payment = await repository.create({
        type: 'PAYMENT',
        amount: payAmount,
        description: creditTx.customerName
          ? `Credit payment received from ${creditTx.customerName}`
          : 'Credit payment received',
        customerName: creditTx.customerName,
        category: 'Credit Payment',
        language: creditTx.language || 'en-IN',
        source: 'manual',
      });
      setTransactions((prev) =>
        prev.some((t) => t.id === payment.id) ? prev : [payment, ...prev]
      );
      return payment;
    },
    [repository, transactions]
  );

  const resetToSamples = useCallback(async () => {
    setStorageError(null);
    const seed = await repository.resetToSamples();
    setTransactions(seed);
  }, [repository]);

  const clearAllTransactions = useCallback(async () => {
    setStorageError(null);
    const cleared = await repository.clearAll();
    setTransactions(cleared);
  }, [repository]);

  const analytics = useMemo(
    () => computeDashboardMetrics(transactions),
    [transactions]
  );

  return {
    transactions,
    summary: analytics.overall,
    todaySummary: analytics.today,
    yesterdaySummary: analytics.yesterday,
    weeklySummary: analytics.weekly,
    monthlySummary: analytics.monthly,
    dailySeries: analytics.dailySeries,
    expenseBreakdown: analytics.expenseBreakdown,
    recentTransactions: analytics.recentTransactions,
    storageMode,
    switchStorageMode,
    isLoading,
    storageError,
    refresh,
    addTransaction,
    deleteTransaction,
    settleCredit,
    resetToSamples,
    clearAllTransactions,
  };
}
