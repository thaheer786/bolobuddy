/**
 * Centralized transaction validation, date-range filtering, record normalization,
 * and financial analytics engine.
 * Keeps SALE & EXPENSE strictly separate from CREDIT & PAYMENT.
 */

export const VALID_TRANSACTION_TYPES = Object.freeze([
  'SALE',
  'EXPENSE',
  'CREDIT',
  'PAYMENT',
]);

export const DATE_PRESETS = Object.freeze({
  ALL: 'allTime',
  TODAY: 'today',
  YESTERDAY: 'yesterday',
  THIS_WEEK: 'thisWeek',
  THIS_MONTH: 'thisMonth',
  CUSTOM: 'custom',
});

const VALID_TYPE_SET = new Set(VALID_TRANSACTION_TYPES);

export function toLocalDateString(isoOrDate = new Date()) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function generateTransactionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getCustomerOutstandingBalance(customerName, transactions = []) {
  const target = String(customerName || '').trim().toLowerCase();
  if (!target) return 0;

  let balance = 0;
  for (const tx of transactions) {
    if ((tx.customerName || '').trim().toLowerCase() !== target) continue;
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'CREDIT') balance += amt;
    if (tx.type === 'PAYMENT') balance -= amt;
  }
  return Math.max(0, Math.round(balance * 100) / 100);
}

export function validateTransaction(payload, existingTransactions = []) {
  if (!payload || !VALID_TYPE_SET.has(payload.type)) {
    return {
      valid: false,
      errorCode: 'INVALID_TYPE',
      message: 'Transaction type must be SALE, EXPENSE, CREDIT, or PAYMENT.',
    };
  }

  if (
    payload.amount === undefined ||
    payload.amount === null ||
    payload.amount === ''
  ) {
    return {
      valid: false,
      errorCode: 'MISSING_AMOUNT',
      message: 'Amount is required.',
    };
  }

  const numericAmount = Number(payload.amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return {
      valid: false,
      errorCode: 'INVALID_AMOUNT',
      message: 'Amount must be greater than zero.',
    };
  }

  const customerName = String(payload.customerName || '').trim();
  if ((payload.type === 'CREDIT' || payload.type === 'PAYMENT') && !customerName) {
    return {
      valid: false,
      errorCode: 'MISSING_CUSTOMER',
      message: `Customer name is required for ${payload.type.toLowerCase()} transactions.`,
    };
  }

  const description = String(
    payload.description || payload.notes || ''
  ).trim();
  if (!description) {
    return {
      valid: false,
      errorCode: 'MISSING_DESCRIPTION',
      message: 'Transaction description is required.',
    };
  }

  if (payload.type === 'PAYMENT') {
    const rounded = Math.round(numericAmount * 100) / 100;
    const outstanding = getCustomerOutstandingBalance(
      customerName,
      existingTransactions
    );
    if (rounded > outstanding) {
      return {
        valid: false,
        errorCode: 'OVERPAYMENT',
        message: `Payment of ₹${rounded} exceeds ${customerName}'s remaining balance of ₹${outstanding}.`,
      };
    }
  }

  return { valid: true };
}

export function buildTransactionRecord(payload) {
  const createdAt = payload.createdAt || new Date().toISOString();
  const description = String(
    payload.description || payload.notes || `${payload.type} entry`
  ).trim();
  const amount = Math.round(Number(payload.amount) * 100) / 100;

  return {
    id: payload.id || generateTransactionId(),
    type: payload.type,
    amount,
    description,
    notes: String(payload.notes || description).trim(),
    customerName: String(payload.customerName || '').trim(),
    date: payload.date || toLocalDateString(createdAt),
    createdAt,
    status: 'CONFIRMED',
    category: payload.category || '',
    language: payload.language || 'en-IN',
    source: payload.source || 'manual',
    ...(payload.clientRequestId
      ? { clientRequestId: payload.clientRequestId }
      : {}),
  };
}

export function getDateRangeBounds(
  { preset = DATE_PRESETS.ALL, startDate = '', endDate = '' } = {},
  refDate = new Date()
) {
  if (preset === DATE_PRESETS.ALL) return { start: null, end: null };

  const startOfDay = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (preset === DATE_PRESETS.TODAY) {
    return { start: startOfDay(refDate), end: endOfDay(refDate) };
  }

  if (preset === DATE_PRESETS.YESTERDAY) {
    const y = new Date(refDate);
    y.setDate(refDate.getDate() - 1);
    return { start: startOfDay(y), end: endOfDay(y) };
  }

  if (preset === DATE_PRESETS.THIS_WEEK) {
    const w = new Date(refDate);
    w.setDate(refDate.getDate() - 6);
    return { start: startOfDay(w), end: endOfDay(refDate) };
  }

  if (preset === DATE_PRESETS.THIS_MONTH) {
    const mStart = new Date(refDate.getFullYear(), refDate.getMonth(), 1, 0, 0, 0, 0);
    return { start: mStart, end: endOfDay(refDate) };
  }

  if (preset === DATE_PRESETS.CUSTOM) {
    let start = null;
    let end = null;
    if (startDate) {
      const [sy, sm, sd] = startDate.split('-').map(Number);
      if (sy && sm && sd) start = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
    }
    if (endDate) {
      const [ey, em, ed] = endDate.split('-').map(Number);
      if (ey && em && ed) end = new Date(ey, em - 1, ed, 23, 59, 59, 999);
    }
    return { start, end };
  }

  return { start: null, end: null };
}

export function filterTransactionsByDateRange(
  transactions = [],
  rangeOptions = {},
  refDate = new Date()
) {
  const { start, end } = getDateRangeBounds(rangeOptions, refDate);
  if (!start && !end) return transactions;

  return transactions.filter((tx) => {
    const txDate = new Date(tx.createdAt);
    if (Number.isNaN(txDate.getTime())) return false;
    if (start && txDate < start) return false;
    if (end && txDate > end) return false;
    return true;
  });
}

export function filterTransactions(
  transactions = [],
  {
    type = 'ALL',
    preset = DATE_PRESETS.ALL,
    startDate = '',
    endDate = '',
    searchQuery = '',
    sortOrder = 'newest',
  } = {},
  refDate = new Date()
) {
  const dateFiltered = filterTransactionsByDateRange(
    transactions,
    { preset, startDate, endDate },
    refDate
  );

  const q = String(searchQuery || '').trim().toLowerCase();

  const matched = dateFiltered.filter((tx) => {
    if (type !== 'ALL' && tx.type !== type) return false;
    if (!q) return true;
    return (
      (tx.customerName || '').toLowerCase().includes(q) ||
      (tx.description || '').toLowerCase().includes(q) ||
      (tx.notes || '').toLowerCase().includes(q) ||
      String(tx.amount).includes(q)
    );
  });

  return [...matched].sort((a, b) => {
    const ta = new Date(a.createdAt).getTime();
    const tb = new Date(b.createdAt).getTime();
    return sortOrder === 'oldest' ? ta - tb : tb - ta;
  });
}

export function classifyExpenseCategory(tx) {
  if (tx.category) return tx.category;
  const text = `${tx.description || ''} ${tx.notes || ''} ${tx.customerName || ''}`.toLowerCase();
  if (/bill|electricity|power|water|internet|recharge|बिजली|बिल|కరెంట్|బిల్లు/.test(text)) {
    return 'Utilities & Bills';
  }
  if (/wholesale|stock|inventory|sugar|oil|pulses|सामान|సరుకులు/.test(text)) {
    return 'Wholesale Stock';
  }
  if (/transport|auto|delivery|petrol|diesel|freight|भाड़ा/.test(text)) {
    return 'Transport & Delivery';
  }
  if (/rent|kiraya|किराया|అద్దె|salary|pagar|జీతం/.test(text)) {
    return 'Rent & Staff';
  }
  return 'General Shop Expense';
}

export function computeExpenseBreakdown(transactions = []) {
  const expenseCatMap = new Map();
  let totalExpenses = 0;

  for (const tx of transactions) {
    if (tx.type !== 'EXPENSE') continue;
    const amt = Number(tx.amount) || 0;
    totalExpenses += amt;
    const cat = classifyExpenseCategory(tx);
    expenseCatMap.set(cat, (expenseCatMap.get(cat) || 0) + amt);
  }

  return Array.from(expenseCatMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100,
      percentage: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Pure financial aggregation engine derived solely from saved transactions.
 */
export function computeFinancialSummary(transactions = []) {
  const creditMap = new Map();
  let totalSales = 0;
  let totalExpenses = 0;
  let totalCredit = 0;
  let totalPayments = 0;

  for (const tx of transactions) {
    if (
      tx.status &&
      tx.status !== 'CONFIRMED' &&
      tx.status !== 'completed' &&
      tx.status !== 'pending' &&
      tx.status !== 'settled'
    ) {
      continue;
    }
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'SALE') totalSales += amt;
    if (tx.type === 'EXPENSE') totalExpenses += amt;
    if (tx.type === 'CREDIT') {
      totalCredit += amt;
      const name = (tx.customerName || 'Walk-in Customer').trim();
      creditMap.set(name, (creditMap.get(name) || 0) + amt);
    }
    if (tx.type === 'PAYMENT') {
      totalPayments += amt;
      const name = (tx.customerName || 'Walk-in Customer').trim();
      creditMap.set(name, Math.max(0, (creditMap.get(name) || 0) - amt));
    }
  }

  const round = (n) => Math.round(n * 100) / 100;
  const estimatedProfit = round(totalSales - totalExpenses);
  const pendingCredit = Math.max(0, round(totalCredit - totalPayments));

  const creditCustomers = Array.from(creditMap.entries())
    .map(([customerName, amount]) => ({
      customerName,
      amount: round(amount),
    }))
    .filter((entry) => entry.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return {
    totalSales: round(totalSales),
    totalExpenses: round(totalExpenses),
    estimatedProfit,
    netBalance: estimatedProfit,
    totalCredit: round(totalCredit),
    totalPayments: round(totalPayments),
    pendingCredit,
    outstandingCredit: pendingCredit,
    count: transactions.length,
    creditCustomers,
  };
}

export function computePeriodSummary(
  transactions = [],
  rangeOptions = {},
  refDate = new Date()
) {
  const scoped = filterTransactionsByDateRange(transactions, rangeOptions, refDate);
  const summary = computeFinancialSummary(scoped);
  return {
    sales: summary.totalSales,
    expenses: summary.totalExpenses,
    profit: summary.estimatedProfit,
    creditAdded: summary.totalCredit,
    paymentsReceived: summary.totalPayments,
    count: summary.count,
    expenseBreakdown: computeExpenseBreakdown(scoped),
  };
}

export function computeDashboardMetrics(transactions = [], refDate = new Date()) {
  const overall = computeFinancialSummary(transactions);
  const today = computePeriodSummary(
    transactions,
    { preset: DATE_PRESETS.TODAY },
    refDate
  );
  const yesterday = computePeriodSummary(
    transactions,
    { preset: DATE_PRESETS.YESTERDAY },
    refDate
  );
  const weekly = computePeriodSummary(
    transactions,
    { preset: DATE_PRESETS.THIS_WEEK },
    refDate
  );
  const monthly = computePeriodSummary(
    transactions,
    { preset: DATE_PRESETS.THIS_MONTH },
    refDate
  );

  // Build 7-day rolling series for trend & bar charts
  const dailySeries = [];
  const bucketIndex = new Map();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(refDate);
    d.setDate(refDate.getDate() - offset);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const bucket = {
      key,
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      dateLabel: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      sales: 0,
      expenses: 0,
      profit: 0,
    };
    bucketIndex.set(key, bucket);
    dailySeries.push(bucket);
  }

  for (const tx of transactions) {
    const txDate = new Date(tx.createdAt);
    if (Number.isNaN(txDate.getTime())) continue;
    const key = `${txDate.getFullYear()}-${txDate.getMonth()}-${txDate.getDate()}`;
    const bucket = bucketIndex.get(key);
    if (!bucket) continue;
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'SALE') bucket.sales += amt;
    if (tx.type === 'EXPENSE') bucket.expenses += amt;
    bucket.profit = bucket.sales - bucket.expenses;
  }

  const expenseBreakdown = computeExpenseBreakdown(transactions);
  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return {
    overall,
    today,
    yesterday,
    weekly,
    monthly,
    dailySeries,
    expenseBreakdown,
    recentTransactions,
  };
}
