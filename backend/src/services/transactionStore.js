import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { TRANSACTION_TYPES } from './nlpParser.js';

const VALID_TYPES = new Set(Object.values(TRANSACTION_TYPES));

function toDateString(iso) {
  return String(iso || new Date().toISOString()).slice(0, 10);
}

function isSameDay(isoString, refDate = new Date()) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
}

export function createSampleTransactions() {
  const now = Date.now();
  const hour = 3600 * 1000;
  const t1 = new Date(now - 3 * hour).toISOString();
  const t2 = new Date(now - 2 * hour).toISOString();
  const t3 = new Date(now - 1 * hour).toISOString();

  return [
    {
      id: 'sample-1',
      type: 'SALE',
      amount: 450,
      description: 'Groceries and milk packets',
      notes: 'Sold groceries and milk packets to Ananya for 450 rupees',
      customerName: 'Ananya',
      date: toDateString(t1),
      createdAt: t1,
      status: 'CONFIRMED',
      language: 'en-IN',
      source: 'voice',
    },
    {
      id: 'sample-2',
      type: 'EXPENSE',
      amount: 1200,
      description: 'Wholesale stock purchase',
      notes: 'रमेश होलसेल से 1200 रुपये का सामान खरीदा',
      customerName: 'Wholesale Mart',
      date: toDateString(t2),
      createdAt: t2,
      status: 'CONFIRMED',
      language: 'hi-IN',
      source: 'voice',
    },
    {
      id: 'sample-3',
      type: 'CREDIT',
      amount: 350,
      description: 'Customer credit given',
      notes: 'రమేష్ కి 350 రూపాయలు అప్పుగా ఇచ్చాను',
      customerName: 'Ramesh',
      date: toDateString(t3),
      createdAt: t3,
      status: 'CONFIRMED',
      language: 'te-IN',
      source: 'voice',
    },
  ];
}

export function computeSummaryFromTransactions(items) {
  const creditByCustomer = new Map();
  let totalSales = 0;
  let totalExpenses = 0;
  let totalCredit = 0;
  let totalPayments = 0;

  for (const tx of items) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'SALE') totalSales += amt;
    if (tx.type === 'EXPENSE') totalExpenses += amt;
    if (tx.type === 'CREDIT') {
      totalCredit += amt;
      const key = (tx.customerName || 'Walk-in Customer').trim();
      creditByCustomer.set(key, (creditByCustomer.get(key) || 0) + amt);
    }
    if (tx.type === 'PAYMENT') {
      totalPayments += amt;
      const key = (tx.customerName || 'Walk-in Customer').trim();
      creditByCustomer.set(key, Math.max(0, (creditByCustomer.get(key) || 0) - amt));
    }
  }

  const estimatedProfit = Math.round((totalSales - totalExpenses) * 100) / 100;
  const pendingCredit = Math.max(
    0,
    Math.round((totalCredit - totalPayments) * 100) / 100
  );

  const customerBalances = Array.from(creditByCustomer.entries())
    .map(([customerName, balance]) => ({
      customerName,
      balance: Math.round(balance * 100) / 100,
    }))
    .filter((entry) => entry.balance > 0)
    .sort((a, b) => b.balance - a.balance);

  return {
    totalSales: Math.round(totalSales * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    estimatedProfit,
    netBalance: estimatedProfit,
    totalCredit: Math.round(totalCredit * 100) / 100,
    totalPayments: Math.round(totalPayments * 100) / 100,
    pendingCredit,
    count: items.length,
    customerBalances,
  };
}

export function getCustomerOutstandingBalance(customerName, items) {
  const target = String(customerName || '').trim().toLowerCase();
  if (!target) return 0;

  let balance = 0;
  for (const tx of items) {
    if ((tx.customerName || '').trim().toLowerCase() !== target) continue;
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'CREDIT') balance += amt;
    if (tx.type === 'PAYMENT') balance -= amt;
  }
  return Math.max(0, Math.round(balance * 100) / 100);
}

export class TransactionStore {
  constructor(filePath) {
    this.filePath = filePath;
  }

  async ensureInitialized() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      const seed = createSampleTransactions();
      await fs.writeFile(this.filePath, JSON.stringify(seed, null, 2), 'utf-8');
    }
  }

  async getAll(filters = {}) {
    await this.ensureInitialized();
    const raw = await fs.readFile(this.filePath, 'utf-8');
    let items = JSON.parse(raw || '[]');

    if (filters.type && VALID_TYPES.has(filters.type)) {
      items = items.filter((tx) => tx.type === filters.type);
    }
    if (filters.customerName) {
      const q = String(filters.customerName).trim().toLowerCase();
      items = items.filter(
        (tx) => (tx.customerName || '').trim().toLowerCase() === q
      );
    }
    if (filters.date) {
      const targetDate = String(filters.date).slice(0, 10);
      items = items.filter(
        (tx) => (tx.date || toDateString(tx.createdAt)) === targetDate
      );
    }
    if (filters.startDate) {
      const start = new Date(`${filters.startDate}T00:00:00`);
      if (!Number.isNaN(start.getTime())) {
        items = items.filter((tx) => new Date(tx.createdAt) >= start);
      }
    }
    if (filters.endDate) {
      const end = new Date(`${filters.endDate}T23:59:59.999`);
      if (!Number.isNaN(end.getTime())) {
        items = items.filter((tx) => new Date(tx.createdAt) <= end);
      }
    }

    return items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getById(id) {
    const items = await this.getAll();
    const found = items.find((tx) => tx.id === id);
    if (!found) {
      const error = new Error('Transaction not found.');
      error.statusCode = 404;
      throw error;
    }
    return found;
  }

  async create(payload) {
    const {
      type,
      amount,
      description = '',
      notes = '',
      customerName = '',
      date,
      language = 'en-IN',
      source = 'manual',
      clientRequestId,
    } = payload || {};

    if (!VALID_TYPES.has(type)) {
      const error = new Error(
        'Transaction type must be SALE, EXPENSE, CREDIT, or PAYMENT.'
      );
      error.statusCode = 400;
      throw error;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      const error = new Error('Amount must be a positive number greater than zero.');
      error.statusCode = 400;
      throw error;
    }

    const trimmedCustomer = String(customerName || '').trim();
    if ((type === 'CREDIT' || type === 'PAYMENT') && !trimmedCustomer) {
      const error = new Error(
        `Customer name is required for ${type} transactions.`
      );
      error.statusCode = 400;
      throw error;
    }

    const resolvedDescription = String(description || notes || '').trim();
    if (!resolvedDescription) {
      const error = new Error('Transaction description is required.');
      error.statusCode = 400;
      throw error;
    }

    const items = await this.getAll();

    // Idempotency guard against duplicate confirmation submissions
    if (clientRequestId) {
      const existing = items.find((tx) => tx.clientRequestId === clientRequestId);
      if (existing) {
        return existing;
      }
    }

    const roundedAmount = Math.round(numericAmount * 100) / 100;

    if (type === 'PAYMENT') {
      const outstanding = getCustomerOutstandingBalance(trimmedCustomer, items);
      if (roundedAmount > outstanding) {
        const error = new Error(
          `Payment of ₹${roundedAmount} exceeds ${trimmedCustomer}'s outstanding credit balance of ₹${outstanding}.`
        );
        error.statusCode = 400;
        throw error;
      }
    }

    const createdAt = new Date().toISOString();
    const newTx = {
      id: crypto.randomUUID(),
      type,
      amount: roundedAmount,
      description: resolvedDescription,
      notes: String(notes || resolvedDescription).trim(),
      customerName: trimmedCustomer,
      date: date || toDateString(createdAt),
      createdAt,
      status: 'CONFIRMED',
      language,
      source,
      ...(clientRequestId ? { clientRequestId } : {}),
    };

    const updated = [newTx, ...items];
    await fs.writeFile(this.filePath, JSON.stringify(updated, null, 2), 'utf-8');
    return newTx;
  }

  async remove(id) {
    const items = await this.getAll();
    const exists = items.some((tx) => tx.id === id);
    if (!exists) {
      const error = new Error('Transaction not found.');
      error.statusCode = 404;
      throw error;
    }
    const updated = items.filter((tx) => tx.id !== id);
    await fs.writeFile(this.filePath, JSON.stringify(updated, null, 2), 'utf-8');
    return { deletedId: id };
  }

  async resetToSamples() {
    await this.ensureInitialized();
    const seed = createSampleTransactions();
    await fs.writeFile(this.filePath, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }

  async getSummary() {
    const items = await this.getAll();
    return computeSummaryFromTransactions(items);
  }

  async getDashboard() {
    const items = await this.getAll();
    const summary = computeSummaryFromTransactions(items);
    const now = new Date();
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(now.getDate() - 1);
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

    const todaySummary = computeSummaryFromTransactions(
      items.filter((tx) => isSameDay(tx.createdAt, now))
    );
    const yesterdaySummary = computeSummaryFromTransactions(
      items.filter((tx) => isSameDay(tx.createdAt, yesterdayDate))
    );
    const weeklySummary = computeSummaryFromTransactions(
      items.filter((tx) => new Date(tx.createdAt) >= weekStart)
    );
    const monthlySummary = computeSummaryFromTransactions(
      items.filter((tx) => new Date(tx.createdAt) >= monthStart)
    );

    const pickPeriod = (s) => ({
      totalSales: s.totalSales,
      totalExpenses: s.totalExpenses,
      estimatedProfit: s.estimatedProfit,
      count: s.count,
    });

    return {
      ...summary,
      today: pickPeriod(todaySummary),
      yesterday: pickPeriod(yesterdaySummary),
      weekly: pickPeriod(weeklySummary),
      monthly: pickPeriod(monthlySummary),
      recentTransactions: items.slice(0, 5),
    };
  }

  async getCustomers() {
    const items = await this.getAll();
    const map = new Map();

    for (const tx of items) {
      const rawName = (tx.customerName || '').trim();
      if (!rawName) continue;
      if (tx.type === 'EXPENSE') continue;

      const key = rawName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: encodeURIComponent(key),
          name: rawName,
          totalCredit: 0,
          totalPaid: 0,
          outstandingCredit: 0,
          paymentHistory: [],
        });
      }

      const entry = map.get(key);
      entry.paymentHistory.push(tx);
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'CREDIT') entry.totalCredit += amt;
      if (tx.type === 'PAYMENT') entry.totalPaid += amt;
    }

    return Array.from(map.values())
      .map((c) => ({
        ...c,
        totalCredit: Math.round(c.totalCredit * 100) / 100,
        totalPaid: Math.round(c.totalPaid * 100) / 100,
        outstandingCredit: Math.max(
          0,
          Math.round((c.totalCredit - c.totalPaid) * 100) / 100
        ),
      }))
      .sort((a, b) => b.outstandingCredit - a.outstandingCredit);
  }

  async getCustomerById(id) {
    const customers = await this.getCustomers();
    const target = decodeURIComponent(String(id || '')).toLowerCase();
    const found = customers.find(
      (c) =>
        c.id.toLowerCase() === String(id || '').toLowerCase() ||
        c.name.toLowerCase() === target
    );
    if (!found) {
      const error = new Error('Customer not found.');
      error.statusCode = 404;
      throw error;
    }
    return found;
  }
}
