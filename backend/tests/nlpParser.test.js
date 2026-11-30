import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTransactionSpeech,
  parseConfirmationSpeech,
  extractAmount,
  extractCustomerName,
} from '../src/services/nlpParser.js';

test('extractAmount parses numeric and spoken amounts across English, Hindi, and Telugu', () => {
  assert.equal(extractAmount('Sold rice for 450 rupees'), 450);
  assert.equal(extractAmount('Paid ₹1,250.50 for electricity bill'), 1250.5);
  assert.equal(extractAmount('Five hundred rupees cash sale'), 500);
  assert.equal(extractAmount('रमेश को ५०० रुपये उधार दिए'), 500);
  assert.equal(extractAmount('Paanch sau rupaye kharch'), 500);
  assert.equal(extractAmount('రమేష్ కి రెండు వందలు అప్పు'), 200);
  assert.equal(extractAmount('Dedh sau rupaye sale'), 150);
});

test('extractCustomerName identifies customer names without stopwords', () => {
  assert.equal(extractCustomerName('Credit 300 rupees to Ramesh'), 'Ramesh');
  assert.equal(extractCustomerName('रमेश को 500 रुपये उधार'), 'रमेश');
  assert.equal(extractCustomerName('రమేష్ కి 400 రూపాయలు అప్పు'), 'రమేష్');
  assert.equal(extractCustomerName('Sold milk for 120 rupees'), '');
});

test('parseTransactionSpeech classifies SALE, EXPENSE, and CREDIT accurately', () => {
  const sale = parseTransactionSpeech('Sold groceries to Priya for 650 rupees', 'en-IN');
  assert.equal(sale.isValid, true);
  assert.equal(sale.type, 'SALE');
  assert.equal(sale.amount, 650);
  assert.equal(sale.customerName, 'Priya');

  const expense = parseTransactionSpeech('दुकान का बिजली बिल 900 रुपये खर्च', 'hi-IN');
  assert.equal(expense.isValid, true);
  assert.equal(expense.type, 'EXPENSE');
  assert.equal(expense.amount, 900);

  const credit = parseTransactionSpeech('సురేష్ కి 250 రూపాయలు అప్పు', 'te-IN');
  assert.equal(credit.isValid, true);
  assert.equal(credit.type, 'CREDIT');
  assert.equal(credit.amount, 250);
  assert.equal(credit.customerName, 'సురేష్');
});

test('parseTransactionSpeech rejects empty or missing-amount speech cleanly', () => {
  const empty = parseTransactionSpeech('   ', 'en-IN');
  assert.equal(empty.isValid, false);
  assert.equal(empty.reason, 'EMPTY_SPEECH');

  const noAmount = parseTransactionSpeech('Sold sugar to Ramesh today', 'en-IN');
  assert.equal(noAmount.isValid, false);
  assert.equal(noAmount.reason, 'MISSING_AMOUNT');
});

test('parseConfirmationSpeech detects confirm and cancel intents in 3 languages', () => {
  assert.equal(parseConfirmationSpeech('Yes confirm').intent, 'CONFIRM');
  assert.equal(parseConfirmationSpeech('हाँ ठीक है').intent, 'CONFIRM');
  assert.equal(parseConfirmationSpeech('అవును సేవ్ చేయి').intent, 'CONFIRM');

  assert.equal(parseConfirmationSpeech('No cancel').intent, 'CANCEL');
  assert.equal(parseConfirmationSpeech('नहीं रद्द करो').intent, 'CANCEL');
  assert.equal(parseConfirmationSpeech('వద్దు').intent, 'CANCEL');

  assert.equal(parseConfirmationSpeech('maybe tomorrow').intent, 'UNCLEAR');
});
