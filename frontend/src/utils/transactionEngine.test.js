import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildTransactionRecord,
  computeFinancialSummary,
  getCustomerOutstandingBalance,
  validateTransaction,
} from './transactionEngine.js';
import { LocalStorageRepository } from '../services/transactionStorage.js';
import { INTENTS, parseTransactionSpeech } from './transactionParser.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Phase 4 Transaction Processing Engine (All 12 Test Cases)', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createMemoryStorage() };
  });

  it('1-4. handles SALE ₹500, EXPENSE ₹200, CREDIT ₹300 (Ramesh), and PAYMENT ₹100 (Ramesh)', async () => {
    const repo = new LocalStorageRepository('phase4_cases_1_4');
    await repo.clearAll();

    const sale = await repo.create({
      type: 'SALE',
      amount: 500,
      description: 'Groceries',
      clientRequestId: 'c1',
    });
    const expense = await repo.create({
      type: 'EXPENSE',
      amount: 200,
      description: 'Transportation',
      clientRequestId: 'c2',
    });
    const credit = await repo.create({
      type: 'CREDIT',
      amount: 300,
      customerName: 'Ramesh',
      description: 'Credit to Ramesh',
      clientRequestId: 'c3',
    });
    const payment = await repo.create({
      type: 'PAYMENT',
      amount: 100,
      customerName: 'Ramesh',
      description: 'Payment from Ramesh',
      clientRequestId: 'c4',
    });

    expect(sale.status).toBe('CONFIRMED');
    expect(expense.status).toBe('CONFIRMED');
    expect(credit.status).toBe('CONFIRMED');
    expect(payment.status).toBe('CONFIRMED');

    const items = await repo.list();
    const summary = computeFinancialSummary(items);
    expect(summary.totalSales).toBe(500);
    expect(summary.totalExpenses).toBe(200);
    expect(summary.estimatedProfit).toBe(300);
    expect(summary.pendingCredit).toBe(200);
    expect(getCustomerOutstandingBalance('Ramesh', items)).toBe(200);
  });

  it('5-8. rejects missing amount, missing customer name, zero amount, and negative amount', () => {
    expect(
      validateTransaction({ type: 'SALE', description: 'Milk' }, []).errorCode
    ).toBe('MISSING_AMOUNT');

    expect(
      validateTransaction({ type: 'CREDIT', amount: 300, description: 'Credit' }, [])
        .errorCode
    ).toBe('MISSING_CUSTOMER');

    expect(
      validateTransaction({ type: 'PAYMENT', amount: 100, description: 'Pay' }, [])
        .errorCode
    ).toBe('MISSING_CUSTOMER');

    expect(
      validateTransaction({ type: 'SALE', amount: 0, description: 'Zero' }, [])
        .errorCode
    ).toBe('INVALID_AMOUNT');

    expect(
      validateTransaction({ type: 'EXPENSE', amount: -250, description: 'Neg' }, [])
        .errorCode
    ).toBe('INVALID_AMOUNT');
  });

  it('9. cancels transaction cleanly without saving anything', async () => {
    const repo = new LocalStorageRepository('phase4_cancel');
    await repo.clearAll();

    const parsed = parseTransactionSpeech('Cancel this transaction.', 'en-IN');
    expect(parsed.intent).toBe(INTENTS.CANCEL);

    const items = await repo.list();
    expect(items.length).toBe(0);
  });

  it('10. prevents duplicate records on duplicate confirmation', async () => {
    const repo = new LocalStorageRepository('phase4_dup');
    await repo.clearAll();

    const first = await repo.create({
      type: 'SALE',
      amount: 500,
      description: 'Groceries',
      clientRequestId: 'confirm-once-uuid',
    });
    const second = await repo.create({
      type: 'SALE',
      amount: 500,
      description: 'Groceries',
      clientRequestId: 'confirm-once-uuid',
    });

    expect(second.id).toBe(first.id);
    const items = await repo.list();
    expect(items.length).toBe(1);
  });

  it('11. calculates exact expected example (Sales 5000, Expenses 1000, Profit 4000, Ramesh credit 500, payment 200 -> 300)', () => {
    const txs = [
      buildTransactionRecord({ type: 'SALE', amount: 5000, description: 'Daily sales' }),
      buildTransactionRecord({ type: 'EXPENSE', amount: 1000, description: 'Shop rent' }),
      buildTransactionRecord({
        type: 'CREDIT',
        amount: 500,
        customerName: 'Ramesh',
        description: 'Credit to Ramesh',
      }),
      buildTransactionRecord({
        type: 'PAYMENT',
        amount: 200,
        customerName: 'Ramesh',
        description: 'Payment from Ramesh',
      }),
    ];

    const summary = computeFinancialSummary(txs);
    expect(summary.totalSales).toBe(5000);
    expect(summary.totalExpenses).toBe(1000);
    expect(summary.estimatedProfit).toBe(4000);
    expect(summary.pendingCredit).toBe(300);
    expect(getCustomerOutstandingBalance('Ramesh', txs)).toBe(300);
  });

  it('12. persists saved transactions across simulated page refresh', async () => {
    const key = 'phase4_persist_refresh';
    const repoBeforeRefresh = new LocalStorageRepository(key);
    await repoBeforeRefresh.clearAll();

    await repoBeforeRefresh.create({
      type: 'SALE',
      amount: 1200,
      description: 'Oil & Rice',
      source: 'voice',
    });

    // Simulate a fresh page reload creating a new repository instance pointing at same localStorage
    const repoAfterRefresh = new LocalStorageRepository(key);
    const restored = await repoAfterRefresh.list();
    expect(restored.length).toBe(1);
    expect(restored[0].amount).toBe(1200);
    expect(restored[0].status).toBe('CONFIRMED');
  });
});
