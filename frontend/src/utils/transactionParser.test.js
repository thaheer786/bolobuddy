import { describe, expect, it } from 'vitest';
import {
  INTENTS,
  QUERY_TYPES,
  buildQueryAnswer,
  parseConfirmationSpeech,
  parseTransactionSpeech,
} from './transactionParser.js';

describe('Phase 3 transactionParser', () => {
  it('parses all 5 required English voice commands accurately', () => {
    const sale = parseTransactionSpeech('I sold groceries for 500 rupees.', 'en-IN');
    expect(sale.isValid).toBe(true);
    expect(sale.intent).toBe(INTENTS.SALE);
    expect(sale.amount).toBe(500);
    expect(sale.customerName).toBe('');
    expect(sale.description.toLowerCase()).toContain('groceries');

    const expense = parseTransactionSpeech(
      'I spent 200 rupees on transportation.',
      'en-IN'
    );
    expect(expense.isValid).toBe(true);
    expect(expense.intent).toBe(INTENTS.EXPENSE);
    expect(expense.amount).toBe(200);
    expect(expense.customerName).toBe('');
    expect(expense.description.toLowerCase()).toContain('transportation');

    const credit = parseTransactionSpeech('Ramesh owes me 300 rupees.', 'en-IN');
    expect(credit.isValid).toBe(true);
    expect(credit.intent).toBe(INTENTS.CREDIT);
    expect(credit.amount).toBe(300);
    expect(credit.customerName).toBe('Ramesh');

    const payment = parseTransactionSpeech('Ramesh paid me 200 rupees.', 'en-IN');
    expect(payment.isValid).toBe(true);
    expect(payment.intent).toBe(INTENTS.PAYMENT);
    expect(payment.amount).toBe(200);
    expect(payment.customerName).toBe('Ramesh');

    expect(parseTransactionSpeech('Sold milk for ₹500').amount).toBe(500);
    expect(parseTransactionSpeech('Sold milk for five hundred rupees').amount).toBe(500);
    expect(parseTransactionSpeech('Sold milk for 500 rs').amount).toBe(500);
    expect(parseTransactionSpeech('Sold milk 500').amount).toBe(500);

    const query = parseTransactionSpeech('How much did I sell today?', 'en-IN');
    expect(query.isValid).toBe(true);
    expect(query.intent).toBe(INTENTS.QUERY);
    expect(query.queryType).toBe(QUERY_TYPES.TODAY_SALES);

    const cancel = parseTransactionSpeech('Cancel this transaction.', 'en-IN');
    expect(cancel.isValid).toBe(true);
    expect(cancel.intent).toBe(INTENTS.CANCEL);
  });

  it('recognizes all 4 business query types and builds answers from live data', () => {
    expect(parseTransactionSpeech("What are today's sales?").queryType).toBe(
      QUERY_TYPES.TODAY_SALES
    );
    expect(parseTransactionSpeech('How much did I spend today?').queryType).toBe(
      QUERY_TYPES.TODAY_EXPENSES
    );
    expect(parseTransactionSpeech('What is my estimated profit?').queryType).toBe(
      QUERY_TYPES.ESTIMATED_PROFIT
    );
    expect(parseTransactionSpeech('How much credit is pending?').queryType).toBe(
      QUERY_TYPES.PENDING_CREDIT
    );

    const answer = buildQueryAnswer({
      queryType: QUERY_TYPES.TODAY_SALES,
      language: 'en-IN',
      todaySummary: { sales: 3550, expenses: 850, profit: 2700 },
      overallSummary: { totalCredit: 1570, creditCustomers: [{}, {}] },
    });
    expect(answer).toContain('3,550');

    const creditAnswerHi = buildQueryAnswer({
      queryType: QUERY_TYPES.PENDING_CREDIT,
      language: 'hi-IN',
      todaySummary: { sales: 0, expenses: 0, profit: 0 },
      overallSummary: { totalCredit: 900, creditCustomers: [{}] },
    });
    expect(creditAnswerHi).toContain('900');

    const profitAnswerTe = buildQueryAnswer({
      queryType: QUERY_TYPES.ESTIMATED_PROFIT,
      language: 'te-IN',
      todaySummary: { sales: 2000, expenses: 500, profit: 1500 },
      overallSummary: { totalCredit: 0, creditCustomers: [] },
    });
    expect(profitAnswerTe).toContain('1,500');
  });

  it('does not guess missing amounts, customer names, or unclear intents', () => {
    expect(parseTransactionSpeech('   ').reason).toBe('EMPTY_SPEECH');
    expect(parseTransactionSpeech('hello there friend').reason).toBe('UNCLEAR_SPEECH');

    const missingIntent = parseTransactionSpeech('500 rupees');
    expect(missingIntent.isValid).toBe(false);
    expect(missingIntent.reason).toBe('UNCLEAR_INTENT');

    const missingAmount = parseTransactionSpeech('I sold groceries to Priya');
    expect(missingAmount.isValid).toBe(false);
    expect(missingAmount.reason).toBe('MISSING_AMOUNT');
    expect(missingAmount.customerName).toBe('Priya');

    const missingCustomer = parseTransactionSpeech('Credit 300 rupees');
    expect(missingCustomer.isValid).toBe(false);
    expect(missingCustomer.reason).toBe('MISSING_CUSTOMER');
    expect(missingCustomer.amount).toBe(300);
  });

  it('supports Hindi and Telugu transactions and confirmation replies', () => {
    const hiSale = parseTransactionSpeech('प्रिया को 450 रुपये का सामान बेचा', 'hi-IN');
    expect(hiSale.isValid).toBe(true);
    expect(hiSale.intent).toBe(INTENTS.SALE);
    expect(hiSale.amount).toBe(450);

    const teCredit = parseTransactionSpeech('రమేష్ కి 350 రూపాయలు అప్పు ఇచ్చాను', 'te-IN');
    expect(teCredit.isValid).toBe(true);
    expect(teCredit.intent).toBe(INTENTS.CREDIT);
    expect(teCredit.amount).toBe(350);
    expect(teCredit.customerName).toBe('రమేష్');

    expect(parseConfirmationSpeech('Yes').intent).toBe('CONFIRM');
    expect(parseConfirmationSpeech('Confirm').intent).toBe('CONFIRM');
    expect(parseConfirmationSpeech('No').intent).toBe('CANCEL');
    expect(parseConfirmationSpeech('Cancel').intent).toBe('CANCEL');
    expect(parseConfirmationSpeech('हाँ').intent).toBe('CONFIRM');
    expect(parseConfirmationSpeech('नहीं').intent).toBe('CANCEL');
    expect(parseConfirmationSpeech('అవును').intent).toBe('CONFIRM');
    expect(parseConfirmationSpeech('వద్దు').intent).toBe('CANCEL');
  });
});
