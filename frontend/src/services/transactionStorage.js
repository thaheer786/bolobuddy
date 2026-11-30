import {
  buildTransactionRecord,
  toLocalDateString,
  validateTransaction,
} from '../utils/transactionEngine.js';

const STORAGE_KEY = 'bolobuddy_transactions_v1';
const MODE_KEY = 'bolobuddy_storage_mode_v1';
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export function getSampleTransactions() {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const makeSample = (id, type, amount, customerName, description, category, language, source, ts) => {
    const createdAt = new Date(ts).toISOString();
    return {
      id,
      type,
      amount,
      description,
      notes: description,
      customerName,
      category,
      date: toLocalDateString(createdAt),
      createdAt,
      status: 'CONFIRMED',
      language,
      source,
    };
  };

  return [
    makeSample(
      'sample-1',
      'SALE',
      1450,
      'Priya Sharma',
      'Rice 10kg, cooking oil & milk packets',
      'Groceries',
      'en-IN',
      'voice',
      now - 1 * hour
    ),
    makeSample(
      'sample-2',
      'PAYMENT',
      250,
      'Ramesh Kumar',
      'Partial credit payment from Ramesh Kumar',
      'Credit Payment',
      'en-IN',
      'voice',
      now - 1.5 * hour
    ),
    makeSample(
      'sample-3',
      'CREDIT',
      900,
      'Ramesh Kumar',
      'రమేష్ కి 900 రూపాయలు సరుకులు అప్పుగా ఇచ్చాను',
      'Credit Khata',
      'te-IN',
      'voice',
      now - 2.5 * hour
    ),
    makeSample(
      'sample-4',
      'EXPENSE',
      850,
      'TSNPDCL Power',
      'दुकान का बिजली बिल 850 रुपये खर्च',
      'Utilities & Bills',
      'hi-IN',
      'voice',
      now - 4 * hour
    ),
    makeSample(
      'sample-5',
      'SALE',
      2100,
      'Lakshmi Devi',
      'Sugar, tea powder, and biscuits bulk order',
      'Groceries',
      'en-IN',
      'manual',
      now - 5.5 * hour
    ),
    makeSample(
      'sample-6',
      'SALE',
      3250,
      'Walk-in Customers',
      'Morning & evening counter cash sales',
      'Counter Sales',
      'en-IN',
      'voice',
      now - 1 * day
    ),
    makeSample(
      'sample-7',
      'EXPENSE',
      1800,
      'Metro Wholesale Mart',
      'Purchased cooking oil & pulses wholesale stock',
      'Wholesale Stock',
      'en-IN',
      'manual',
      now - 1 * day - 3 * hour
    ),
    makeSample(
      'sample-8',
      'CREDIT',
      920,
      'Suresh Reddy',
      'Monthly groceries on credit khata',
      'Credit Khata',
      'en-IN',
      'voice',
      now - 2 * day
    ),
    makeSample(
      'sample-9',
      'SALE',
      2890,
      'Priya Sharma',
      'Festival dry fruits & packaged snacks',
      'Groceries',
      'hi-IN',
      'voice',
      now - 3 * day
    ),
    makeSample(
      'sample-10',
      'EXPENSE',
      600,
      'Local Auto Delivery',
      'Transport & unloading charges for flour sacks',
      'Transport & Delivery',
      'en-IN',
      'manual',
      now - 4 * day
    ),
  ];
}

export class LocalStorageRepository {
  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  ensureInitialized() {
    const raw = window.localStorage.getItem(this.storageKey);
    if (raw === null) {
      const seed = getSampleTransactions();
      window.localStorage.setItem(this.storageKey, JSON.stringify(seed));
      return seed;
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async list() {
    const items = this.ensureInitialized();
    return [...items].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async create(payload) {
    const items = await this.list();

    if (payload?.clientRequestId) {
      const duplicate = items.find(
        (tx) => tx.clientRequestId === payload.clientRequestId
      );
      if (duplicate) return duplicate;
    }

    const validation = validateTransaction(payload, items);
    if (!validation.valid) {
      const error = new Error(validation.message);
      error.code = validation.errorCode;
      throw error;
    }

    const newTx = buildTransactionRecord(payload);
    const updated = [newTx, ...items];
    window.localStorage.setItem(this.storageKey, JSON.stringify(updated));
    return newTx;
  }

  async remove(id) {
    const items = await this.list();
    const updated = items.filter((tx) => tx.id !== id);
    window.localStorage.setItem(this.storageKey, JSON.stringify(updated));
    return updated;
  }

  async resetToSamples() {
    const seed = getSampleTransactions();
    window.localStorage.setItem(this.storageKey, JSON.stringify(seed));
    return seed;
  }

  async clearAll() {
    window.localStorage.setItem(this.storageKey, JSON.stringify([]));
    return [];
  }
}

export class ApiStorageRepository {
  constructor(baseUrl = API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async list() {
    const res = await fetch(`${this.baseUrl}/transactions`);
    if (!res.ok) throw new Error('Unable to fetch transactions from server');
    const json = await res.json();
    return json.data || [];
  }

  async create(payload) {
    const res = await fetch(`${this.baseUrl}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Server rejected transaction');
    }
    const json = await res.json();
    return json.data;
  }

  async remove(id) {
    const res = await fetch(`${this.baseUrl}/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Unable to delete transaction on server');
    return this.list();
  }

  async resetToSamples() {
    const res = await fetch(`${this.baseUrl}/transactions/reset-samples`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Unable to reset sample data on server');
    const json = await res.json();
    return json.data || [];
  }

  async clearAll() {
    const items = await this.list();
    for (const tx of items) {
      await fetch(`${this.baseUrl}/transactions/${encodeURIComponent(tx.id)}`, {
        method: 'DELETE',
      });
    }
    return [];
  }
}

export function getInitialStorageMode() {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(MODE_KEY);
    if (saved === 'api' || saved === 'localstorage') return saved;
  }
  return import.meta.env.VITE_STORAGE_MODE === 'api' ? 'api' : 'localstorage';
}

export function saveStorageMode(mode) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(MODE_KEY, mode);
  }
}

export function createTransactionRepository(mode = 'localstorage') {
  return mode === 'api' ? new ApiStorageRepository() : new LocalStorageRepository();
}
