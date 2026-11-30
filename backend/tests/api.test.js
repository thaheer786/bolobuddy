import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createApp } from '../src/app.js';
import { TransactionStore } from '../src/services/transactionStore.js';

async function startTestServer() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bolobuddy-test-'));
  const filePath = path.join(tmpDir, 'transactions.json');
  const store = new TransactionStore(filePath);
  const app = createApp({ store });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await fs.rm(tmpDir, { recursive: true, force: true });
    },
  };
}

test('Backend API health, parse, transactions, dashboard, and customers lifecycle', async () => {
  const ctx = await startTestServer();
  try {
    const healthRes = await fetch(`${ctx.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');

    // Parse SALE, EXPENSE, CREDIT, and PAYMENT
    const parsePayment = await fetch(`${ctx.baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: 'Ramesh paid me 200 rupees',
        language: 'en-IN',
      }),
    });
    assert.equal(parsePayment.status, 200);
    const parsedPayment = await parsePayment.json();
    assert.equal(parsedPayment.data.type, 'PAYMENT');
    assert.equal(parsedPayment.data.amount, 200);
    assert.equal(parsedPayment.data.customerName, 'Ramesh');

    // List seeded transactions (3 sample items)
    const listRes = await fetch(`${ctx.baseUrl}/api/transactions`);
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.data.length, 3);

    // Create SALE transaction with idempotency key
    const reqId = 'dup-test-1';
    const createRes = await fetch(`${ctx.baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'SALE',
        amount: 500,
        description: 'Groceries',
        customerName: 'Meena',
        language: 'en-IN',
        source: 'voice',
        clientRequestId: reqId,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.data.status, 'CONFIRMED');
    assert.equal(created.data.amount, 500);

    // Duplicate submission with same clientRequestId must not create a second row
    const dupRes = await fetch(`${ctx.baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'SALE',
        amount: 500,
        description: 'Groceries',
        customerName: 'Meena',
        clientRequestId: reqId,
      }),
    });
    assert.equal(dupRes.status, 201);
    const dupJson = await dupRes.json();
    assert.equal(dupJson.data.id, created.data.id);
    assert.equal(dupJson.summary.count, 4);

    // GET /api/transactions/:id
    const singleRes = await fetch(`${ctx.baseUrl}/api/transactions/${created.data.id}`);
    assert.equal(singleRes.status, 200);
    const singleJson = await singleRes.json();
    assert.equal(singleJson.data.id, created.data.id);

    // PAYMENT against Ramesh (seeded with ₹350 credit)
    const payRes = await fetch(`${ctx.baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'PAYMENT',
        amount: 100,
        description: 'Partial credit payment',
        customerName: 'Ramesh',
      }),
    });
    assert.equal(payRes.status, 201);

    // Overpayment guard (Ramesh has ₹250 remaining; paying ₹300 must fail)
    const overpayRes = await fetch(`${ctx.baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'PAYMENT',
        amount: 300,
        description: 'Overpayment test',
        customerName: 'Ramesh',
      }),
    });
    assert.equal(overpayRes.status, 400);

    // Zero/Negative amount and missing customer validation
    const zeroRes = await fetch(`${ctx.baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'SALE', amount: 0, description: 'Zero' }),
    });
    assert.equal(zeroRes.status, 400);

    const missingCustRes = await fetch(`${ctx.baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'CREDIT', amount: 100, description: 'Credit' }),
    });
    assert.equal(missingCustRes.status, 400);

    // Dashboard & Customers endpoints
    const dashRes = await fetch(`${ctx.baseUrl}/api/dashboard`);
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.equal(dash.data.totalSales, 950);
    assert.equal(dash.data.totalExpenses, 1200);
    assert.equal(dash.data.estimatedProfit, -250);
    assert.equal(dash.data.pendingCredit, 250);
    assert.equal(typeof dash.data.weekly.totalSales, 'number');
    assert.equal(typeof dash.data.monthly.totalSales, 'number');

    // Date filter query on /api/transactions
    const todayIso = new Date().toISOString().slice(0, 10);
    const datedRes = await fetch(
      `${ctx.baseUrl}/api/transactions?startDate=${todayIso}&endDate=${todayIso}`
    );
    assert.equal(datedRes.status, 200);

    const custListRes = await fetch(`${ctx.baseUrl}/api/customers`);
    assert.equal(custListRes.status, 200);
    const custList = await custListRes.json();
    const ramesh = custList.data.find((c) => c.name === 'Ramesh');
    assert.equal(ramesh.outstandingCredit, 250);

    const custOneRes = await fetch(`${ctx.baseUrl}/api/customers/${ramesh.id}`);
    assert.equal(custOneRes.status, 200);
    const custOne = await custOneRes.json();
    assert.equal(custOne.data.paymentHistory.length, 2);

    // Delete created SALE
    const delRes = await fetch(`${ctx.baseUrl}/api/transactions/${created.data.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
  } finally {
    await ctx.close();
  }
});
