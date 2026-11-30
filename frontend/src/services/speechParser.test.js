import { describe, expect, it } from 'vitest';
import {
  parseTransactionSpeech,
  parseConfirmationSpeech,
} from './speechParser.js';

describe('speechParser (frontend)', () => {
  it('parses English, Hindi, and Telugu voice transactions', () => {
    const en = parseTransactionSpeech('Sold milk to Anita for 180 rupees', 'en-IN');
    expect(en.isValid).toBe(true);
    expect(en.type).toBe('SALE');
    expect(en.amount).toBe(180);
    expect(en.customerName).toBe('Anita');

    const hi = parseTransactionSpeech('रमेश को 600 रुपये उधार दिए', 'hi-IN');
    expect(hi.isValid).toBe(true);
    expect(hi.type).toBe('CREDIT');
    expect(hi.amount).toBe(600);
    expect(hi.customerName).toBe('रमेश');

    const te = parseTransactionSpeech('సరుకులు 950 రూపాయలు ఖర్చు', 'te-IN');
    expect(te.isValid).toBe(true);
    expect(te.type).toBe('EXPENSE');
    expect(te.amount).toBe(950);
  });

  it('returns MISSING_AMOUNT when speech lacks an amount', () => {
    const res = parseTransactionSpeech('Credit given to Suresh', 'en-IN');
    expect(res.isValid).toBe(false);
    expect(res.reason).toBe('MISSING_AMOUNT');
  });

  it('detects confirmation and cancellation phrases', () => {
    expect(parseConfirmationSpeech('Yes save it').intent).toBe('CONFIRM');
    expect(parseConfirmationSpeech('हाँ ठीक है').intent).toBe('CONFIRM');
    expect(parseConfirmationSpeech('అవును').intent).toBe('CONFIRM');

    expect(parseConfirmationSpeech('No cancel').intent).toBe('CANCEL');
    expect(parseConfirmationSpeech('नहीं').intent).toBe('CANCEL');
    expect(parseConfirmationSpeech('వద్దు').intent).toBe('CANCEL');
  });
});
