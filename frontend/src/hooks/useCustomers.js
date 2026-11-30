import { useCallback, useMemo, useState } from 'react';
import {
  createCustomerRecord,
  getSampleCustomers,
  loadCustomers,
  persistCustomers,
} from '../services/customersStorage.js';

export function useCustomers(transactions = []) {
  const [customers, setCustomers] = useState(loadCustomers);

  const addCustomer = useCallback((payload) => {
    const record = createCustomerRecord(payload);
    setCustomers((prev) => {
      const next = [record, ...prev];
      persistCustomers(next);
      return next;
    });
    return record;
  }, []);

  const deleteCustomer = useCallback((id) => {
    setCustomers((prev) => {
      const next = prev.filter((c) => c.id !== id);
      persistCustomers(next);
      return next;
    });
  }, []);

  const resetCustomersToSamples = useCallback(() => {
    const seed = getSampleCustomers();
    persistCustomers(seed);
    setCustomers(seed);
    return seed;
  }, []);

  const clearAllCustomers = useCallback(() => {
    persistCustomers([]);
    setCustomers([]);
  }, []);

  const enrichedCustomers = useMemo(() => {
    const map = new Map();

    for (const c of customers) {
      map.set(c.name.toLowerCase(), {
        ...c,
        totalCredit: 0,
        totalPaid: 0,
        totalCashSales: 0,
        outstandingCredit: 0,
        history: [],
      });
    }

    for (const tx of transactions) {
      const rawName = (tx.customerName || '').trim();
      if (!rawName) continue;
      const key = rawName.toLowerCase();
      if (!map.has(key) && tx.type === 'EXPENSE') continue;

      if (!map.has(key)) {
        map.set(key, {
          id: `auto-${key}`,
          name: rawName,
          phone: '',
          note: 'Added from transaction',
          createdAt: tx.createdAt,
          totalCredit: 0,
          totalPaid: 0,
          totalCashSales: 0,
          outstandingCredit: 0,
          history: [],
          isAutoDiscovered: true,
        });
      }

      const entry = map.get(key);
      entry.history.push(tx);
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'CREDIT') entry.totalCredit += amt;
      if (tx.type === 'PAYMENT') entry.totalPaid += amt;
      if (tx.type === 'SALE') entry.totalCashSales += amt;
    }

    return Array.from(map.values())
      .map((entry) => ({
        ...entry,
        totalCredit: Math.round(entry.totalCredit * 100) / 100,
        totalPaid: Math.round(entry.totalPaid * 100) / 100,
        totalCashSales: Math.round(entry.totalCashSales * 100) / 100,
        outstandingCredit: Math.max(
          0,
          Math.round((entry.totalCredit - entry.totalPaid) * 100) / 100
        ),
      }))
      .sort((a, b) => {
        if (b.outstandingCredit !== a.outstandingCredit) {
          return b.outstandingCredit - a.outstandingCredit;
        }
        return a.name.localeCompare(b.name);
      });
  }, [customers, transactions]);

  return {
    customers: enrichedCustomers,
    addCustomer,
    deleteCustomer,
    resetCustomersToSamples,
    clearAllCustomers,
  };
}
