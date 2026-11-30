import {
  parseTransactionSpeech,
  parseConfirmationSpeech,
} from '../services/nlpParser.js';

export function parseSpeechController(req, res) {
  const { transcript, language = 'en-IN', mode = 'transaction' } = req.body || {};

  if (typeof transcript !== 'string') {
    return res.status(400).json({
      error: 'Validation error',
      message: 'A text transcript string is required.',
    });
  }

  if (mode === 'confirmation') {
    const result = parseConfirmationSpeech(transcript);
    return res.json({ data: result });
  }

  const parsed = parseTransactionSpeech(transcript, language);
  return res.json({ data: parsed });
}
