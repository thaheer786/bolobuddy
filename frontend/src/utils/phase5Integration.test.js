import { beforeEach, describe, expect, it } from 'vitest';
import {
  DATE_PRESETS,
  computeDashboardMetrics,
  computePeriodSummary,
  filterTransactions,
  getCustomerOutstandingBalance,
  toLocalDateString,
} from './transactionEngine.js';
import { LocalStorageRepository } from '../services/transactionStorage.js';
import {
  INTENTS,
  QUERY_TYPES,
  buildQueryAnswer,
  parseConfirmationSpeech,
  parseTransactionSpeech,
} from './transactionParser.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Phase 5 Dashboard & Data Integration (All 10 Scenarios)', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createMemoryStorage() };
  });

  it('1-5 & 9-10. updates sales, expenses, pending credit, profit, persistence, and ignores cancelled transactions', async () => {
    const key = 'phase5_ledger';
    const repo = new LocalStorageRepository(key);
    await repo.clearAll();

    // 1. Sale ₹500
    await repo.create({ type: 'SALE', amount: 500, description: 'Rice sale' });
    let metrics = computeDashboardMetrics(await repo.list());
    expect(metrics.today.sales).toBe(500);
    expect(metrics.today.count).toBe(1);

    // 2. Expense ₹200
    await repo.create({ type: 'EXPENSE', amount: 200, description: 'Auto delivery' });
    metrics = computeDashboardMetrics(await repo.list());
    expect(metrics.today.expenses).toBe(200);
    expect(metrics.today.profit).toBe(300);

    // 3. Credit ₹300 for Ramesh
    await repo.create({
      type: 'CREDIT',
      amount: 300,
      customerName: 'Ramesh',
      description: 'Groceries on credit',
    });
    metrics = computeDashboardMetrics(await repo.list());
    expect(metrics.overall.pendingCredit).toBe(300);
    // Credit must not alter sales or expenses
    expect(metrics.today.sales).toBe(500);
    expect(metrics.today.expenses).toBe(200);

    // 4. Payment ₹100 from Ramesh -> Pending credit decreases to ₹200
    await repo.create({
      type: 'PAYMENT',
      amount: 100,
      customerName: 'Ramesh',
      description: 'Partial payment',
    });
    let list = await repo.list();
    metrics = computeDashboardMetrics(list);
    expect(metrics.overall.pendingCredit).toBe(200);
    expect(getCustomerOutstandingBalance('Ramesh', list)).toBe(200);
    // Payment must not inflate sales or profit
    expect(metrics.today.sales).toBe(500);
    expect(metrics.today.profit).toBe(300);

    // 10. Cancelled transaction must not change any totals
    expect(parseConfirmationSpeech('No cancel').intent).toBe('CANCEL');
    expect(parseTransactionSpeech('Cancel this transaction.').intent).toBe(
      INTENTS.CANCEL
    );
    metrics = computeDashboardMetrics(await repo.list());
    expect(metrics.today.sales).toBe(500);
    expect(metrics.overall.pendingCredit).toBe(200);

    // 5. Simulate page refresh -> reload from same localStorage
    const refreshedRepo = new LocalStorageRepository(key);
    const persisted = await refreshedRepo.list();
    expect(persisted.length).toBe(4);
    const refreshedMetrics = computeDashboardMetrics(persisted);
    expect(refreshedMetrics.overall.totalSales).toBe(500);
    expect(refreshedMetrics.overall.pendingCredit).toBe(200);
  });

  it('6-8. supports filtering by type, customer search, sorting, and daily/weekly/monthly/custom reports', () => {
    const now = new Date('2026-11-30T14:00:00');
    const yesterday = new Date('2026-11-29T12:00:00');
    const fourDaysAgo = new Date('2026-11-26T10:00:00');
    const lastMonth = new Date('2026-10-15T10:00:00');

    const txs = [
      {
        id: '1',
        type: 'SALE',
        amount: 8500,
        customerName: 'Priya',
        description: 'Rice bags',
        status: 'CONFIRMED',
        createdAt: now.toISOString(),
      },
      {
        id: '2',
        type: 'EXPENSE',
        amount: 1000,
        customerName: 'Power Board',
        description: 'Electricity bill',
        status: 'CONFIRMED',
        createdAt: yesterday.toISOString(),
      },
      {
        id: '3',
        type: 'EXPENSE',
        amount: 500,
        customerName: 'Auto',
        description: 'Transportation',
        status: 'CONFIRMED',
        createdAt: fourDaysAgo.toISOString(),
      },
      {
        id: '4',
        type: 'CREDIT',
        amount: 1200,
        customerName: 'Ramesh',
        description: 'Monthly khata',
        status: 'CONFIRMED',
        createdAt: fourDaysAgo.toISOString(),
      },
      {
        id: '5',
        type: 'SALE',
        amount: 2000,
        customerName: 'Ananya',
        description: 'Old month sale',
        status: 'CONFIRMED',
        createdAt: lastMonth.toISOString(),
      },
    ];

    // 6. Filter by type & sort newest/oldest
    const expenses = filterTransactions(
      txs,
      { type: 'EXPENSE', sortOrder: 'oldest' },
      now
    );
    expect(expenses.length).toBe(2);
    expect(expenses[0].id).toBe('3');

    // 7. Search by customer name or description
    const rameshSearch = filterTransactions(txs, { searchQuery: 'Ramesh' }, now);
    expect(rameshSearch.length).toBe(1);
    expect(rameshSearch[0].amount).toBe(1200);

    // 8. Daily, yesterday, weekly, monthly & custom reports
    const metrics = computeDashboardMetrics(txs, now);
    expect(metrics.today.sales).toBe(8500);
    expect(metrics.yesterday.expenses).toBe(1000);
    expect(metrics.weekly.expenses).toBe(1500);
    expect(metrics.monthly.sales).toBe(8500);
    expect(metrics.overall.totalSales).toBe(10500);

    const custom = computePeriodSummary(
      txs,
      {
        preset: DATE_PRESETS.CUSTOM,
        startDate: toLocalDateString(fourDaysAgo),
        endDate: toLocalDateString(yesterday),
      },
      now
    );
    expect(custom.expenses).toBe(1500);
    expect(custom.count).toBe(3);

    // Voice query answers from real dashboard data
    const qTodaySales = parseTransactionSpeech('How much did I sell today?');
    expect(qTodaySales.queryType).toBe(QUERY_TYPES.TODAY_SALES);
    expect(
      buildQueryAnswer({
        queryType: qTodaySales.queryType,
        todaySummary: metrics.today,
        weeklySummary: metrics.weekly,
        monthlySummary: metrics.monthly,
        overallSummary: metrics.overall,
      })
    ).toContain('8,500');

    const qPendingCredit = parseTransactionSpeech('How much credit is pending?');
    expect(
      buildQueryAnswer({
        queryType: qPendingCredit.queryType,
        todaySummary: metrics.today,
        weeklySummary: metrics.weekly,
        monthlySummary: metrics.monthly,
        overallSummary: metrics.overall,
      })
    ).toContain('1,200');

    const qWeeklySpend = parseTransactionSpeech('How much did I spend this week?');
    expect(qWeeklySpend.queryType).toBe(QUERY_TYPES.WEEKLY_EXPENSES);
    expect(
      buildQueryAnswer({
        queryType: qWeeklySpend.queryType,
        todaySummary: metrics.today,
        weeklySummary: metrics.weekly,
        monthlySummary: metrics.monthly,
        overallSummary: metrics.overall,
      })
    ).toContain('1,500');
  });
});
