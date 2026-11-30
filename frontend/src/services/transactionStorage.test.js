import { beforeEach, describe, expect, it } from 'vitest';
import { LocalStorageRepository } from './transactionStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('LocalStorageRepository', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createMemoryStorage() };
  });

  it('seeds sample data on first load and supports create/dedupe/delete/reset/clear', async () => {
    const repo = new LocalStorageRepository('test_key');
    const initial = await repo.list();
    expect(initial.length).toBe(10);

    const created = await repo.create({
      type: 'SALE',
      amount: 550,
      description: 'Sugar and tea',
      customerName: 'Vikram',
      language: 'en-IN',
      source: 'voice',
      clientRequestId: 'req-123',
    });
    expect(created.amount).toBe(550);
    expect(created.status).toBe('CONFIRMED');

    // Duplicate clientRequestId should return existing transaction without adding a duplicate
    const dup = await repo.create({
      type: 'SALE',
      amount: 550,
      description: 'Sugar and tea',
      customerName: 'Vikram',
      clientRequestId: 'req-123',
    });
    expect(dup.id).toBe(created.id);

    const afterCreate = await repo.list();
    expect(afterCreate.length).toBe(11);

    await repo.remove(created.id);
    const afterDelete = await repo.list();
    expect(afterDelete.length).toBe(10);

    await repo.clearAll();
    const afterClear = await repo.list();
    expect(afterClear.length).toBe(0);

    await repo.resetToSamples();
    const afterReset = await repo.list();
    expect(afterReset.length).toBe(10);
  });

  it('rejects zero, negative, missing customer, and overpayment transactions', async () => {
    const repo = new LocalStorageRepository('test_validation_key');
    await repo.clearAll();

    await expect(
      repo.create({ type: 'SALE', amount: 0, description: 'Zero sale' })
    ).rejects.toThrow();

    await expect(
      repo.create({ type: 'EXPENSE', amount: -50, description: 'Neg expense' })
    ).rejects.toThrow();

    await expect(
      repo.create({ type: 'CREDIT', amount: 300, description: 'Credit' })
    ).rejects.toThrow();

    await repo.create({
      type: 'CREDIT',
      amount: 300,
      customerName: 'Ramesh',
      description: 'Credit to Ramesh',
    });

    // Paying more than ₹300 outstanding must be rejected
    await expect(
      repo.create({
        type: 'PAYMENT',
        amount: 400,
        customerName: 'Ramesh',
        description: 'Overpayment',
      })
    ).rejects.toThrow(/exceeds/i);
  });
});
