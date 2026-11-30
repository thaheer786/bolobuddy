/**
 * Multilingual rule-based NLP parser for BoloBuddy backend (/api/parse).
 * Supports SALE, EXPENSE, CREDIT, and PAYMENT across English, Hindi, and Telugu.
 */

export const TRANSACTION_TYPES = Object.freeze({
  SALE: 'SALE',
  EXPENSE: 'EXPENSE',
  CREDIT: 'CREDIT',
  PAYMENT: 'PAYMENT',
});

const DIGIT_MAP = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4',
  '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9',
};

const NUMBER_WORDS = {
  zero: 0, one: 1, a: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, thousand: 1000, lakh: 100000, lac: 100000,

  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5,
  chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10,
  bees: 20, tees: 30, chalis: 40, pachaas: 50, pachas: 50,
  saath: 60, sattar: 70, assi: 80, nabbe: 90,
  sau: 100, so: 100, hazaar: 1000, hazar: 1000,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5,
  'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
  'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50,
  'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90,
  'सौ': 100, 'हजार': 1000, 'हज़ार': 1000, 'लाख': 100000,

  okati: 1, oka: 1, rendu: 2, moodu: 3, nalugu: 4, aidu: 5,
  aaru: 6, edu: 7, enimidi: 8, tommidi: 9, padi: 10,
  iravai: 20, muppai: 30, nalabhai: 40, yabhai: 50,
  aravai: 60, debbai: 70, enabhai: 80, tombhai: 90,
  vanda: 100, vandalu: 100, veyyi: 1000, velu: 1000, laksha: 100000,
  'ఒక': 1, 'ఒకటి': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5,
  'ఆరు': 6, 'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'పది': 10,
  'ఇరవై': 20, 'ముప్పై': 30, 'నలభై': 40, 'యాభై': 50,
  'అరవై': 60, 'డెబ్బై': 70, 'ఎనభై': 80, 'తొంభై': 90,
  'వంద': 100, 'వందలు': 100, 'వెయ్యి': 1000, 'వేలు': 1000, 'లక్ష': 100000,
};

const SPECIAL_MULTIPLIERS = {
  dedh: 150,
  'डेढ़': 150,
  dhai: 250,
  'ढाई': 250,
};

const PAYMENT_KEYWORDS = [
  'paid me', 'gave me', 'paid back', 'repaid', 'repayment', 'settled',
  'received payment', 'payment from', 'credit payment', 'udhaar wapas',
  'udhar wapas', 'baaki diya', 'baki diya', 'chukaya',
  'ने दिए', 'वापस दिए', 'उधार चुकाया', 'बाकी चुकाया', 'भुगतान किया',
  'ఇచ్చాడు', 'ఇచ్చారు', 'చెల్లించాడు', 'బాకీ కట్టాడు', 'తిరిగి ఇచ్చాడు',
];

const TYPE_KEYWORDS = {
  CREDIT: [
    'on credit', 'credit', 'udhaar', 'udhar', 'borrowed', 'owes me', 'owes', 'owe',
    'khata', 'due', 'pending', 'pay later', 'given credit', 'to collect',
    'उधार', 'उधारी', 'बाकी', 'खाता', 'खाते में', 'बाक़ी',
    'baaki', 'baki', 'udhari', 'khate mein', 'khate me',
    'అప్పు', 'బాకీ', 'ఖాతా', 'క్రెడిట్', 'అప్పుగా', 'బాకీ ఉంది',
    'appu', 'appuga', 'kredit',
  ],
  EXPENSE: [
    'expense', 'expenses', 'spent', 'paid for', 'paid', 'bought', 'buy',
    'purchase', 'purchased', 'bill', 'rent', 'electricity', 'salary',
    'transport', 'transportation', 'delivery', 'repair', 'petrol', 'diesel',
    'wholesale', 'stock', 'supplier', 'maintenance',
    'खर्च', 'खर्चा', 'खर्चे', 'दिया', 'दिए', 'खरीदा', 'खरीदी', 'खरीदे',
    'बिल', 'किराया', 'पगार', 'बिजली', 'सैलरी', 'भाड़ा', 'सामान खरीदा',
    'kharch', 'kharcha', 'kharche', 'kharida', 'kharidi', 'diya', 'diye',
    'bill', 'kiraya', 'pagar', 'bijli',
    'ఖర్చు', 'ఖర్చులు', 'కొన్నాను', 'చెల్లించాను', 'ఇచ్చాను', 'బిల్లు',
    'అద్దె', 'జీతం', 'కరెంట్ బిల్లు',
    'kharchu', 'konnanu', 'chellinchanu', 'ichanu', 'billu', 'adde', 'jeetam',
  ],
  SALE: [
    'sale', 'sales', 'sold', 'sell', 'earned', 'cash received', 'received',
    'got', 'income', 'customer paid', 'revenue',
    'बेचा', 'बेची', 'बेचे', 'बिक्री', 'सेल', 'मिला', 'मिले', 'आया',
    'आये', 'नकद', 'कमाई', 'बिका',
    'becha', 'bechi', 'beche', 'bikri', 'bika', 'mila', 'mile', 'nakad', 'kamai',
    'అమ్మాను', 'అమ్మకం', 'అమ్మకాలు', 'వచ్చింది', 'వచ్చాయి', 'సేల్', 'నగదు',
    'ammanu', 'ammakam', 'vachindi', 'vachayi', 'nagadu',
  ],
};

const CONFIRM_KEYWORDS = [
  'yes', 'yeah', 'yep', 'confirm', 'confirmed', 'save', 'ok', 'okay',
  'correct', 'right', 'go ahead', 'sure', 'do it',
  'haan', 'ha', 'han', 'ji', 'theek hai', 'thik hai', 'pakka', 'sahi hai', 'save karo',
  'हाँ', 'हां', 'जी', 'ठीक है', 'सही है', 'पक्का', 'सेव करो', 'हा',
  'avunu', 'sare', 'confirm cheyyi', 'save cheyyi', 'nijame',
  'అవును', 'సరే', 'నిజమే', 'సేవ్ చేయి', 'కన్ఫర్మ్',
];

const CANCEL_KEYWORDS = [
  'no', 'nope', 'cancel', 'discard', 'stop', 'wrong', 'dont save', "don't save",
  'delete', 'abort', 'retry',
  'nahi', 'na', 'mat karo', 'galat', 'radd', 'ruko',
  'नहीं', 'ना', 'मत करो', 'गलत', 'रद्द', 'रद्द करो', 'रुको',
  'vaddu', 'kadu', 'cancel cheyyi', 'tappu',
  'వద్దు', 'కాదు', 'రద్దు', 'తప్పు', 'ఆపు',
];

const STOP_NAMES = new Set([
  'i', 'me', 'my', 'we', 'us', 'our', 'you', 'your', 'this', 'that', 'it', 'today',
  'yesterday', 'morning', 'evening', 'night', 'rupees', 'rupee', 'rs', 'inr', 'cash',
  'sale', 'sales', 'expense', 'expenses', 'credit', 'payment', 'udhaar', 'udhar',
  'baaki', 'baki', 'khata', 'appu', 'shop', 'store', 'groceries', 'grocery', 'milk',
  'rice', 'sugar', 'oil', 'tea', 'coffee', 'bread', 'flour', 'atta', 'dal', 'rent',
  'bill', 'electricity', 'transport', 'transportation', 'delivery', 'petrol', 'diesel',
  'salary', 'customer', 'someone',
  'रुपये', 'रुपए', 'रुपया', 'नकद', 'उधार', 'खर्च', 'बिक्री', 'आज', 'बिल', 'किराया',
  'రూపాయలు', 'రూపాయి', 'నగదు', 'అప్పు', 'ఖర్చు', 'అమ్మకం', 'ఈరోజు', 'బిల్లు', 'అద్దె',
]);

export function normalizeDigits(text) {
  return String(text || '').replace(/[०-९౦-౯]/g, (ch) => DIGIT_MAP[ch] ?? ch);
}

export function extractAmount(rawText) {
  const text = normalizeDigits(rawText).toLowerCase();

  for (const [word, val] of Object.entries(SPECIAL_MULTIPLIERS)) {
    if (text.includes(word)) {
      return val;
    }
  }

  const currencyRegex =
    /(?:₹|rs\.?|inr|rupees?)\s*([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)|([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)\s*(?:₹|rs\.?|inr|rupees?|रुपये|रुपए|रुपया|రూపాయలు|రూపాయల)/i;
  const currencyMatch = text.match(currencyRegex);
  if (currencyMatch) {
    const numStr = (currencyMatch[1] || currencyMatch[2]).replace(/,/g, '');
    const parsed = parseFloat(numStr);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }

  const digitMultiplierMatch = text.match(
    /([0-9]+(?:\.[0-9]+)?)\s*(hundred|thousand|lakh|lac|sau|so|hazaar|hazar|सौ|हजार|हज़ार|लाख|vanda|vandalu|veyyi|velu|laksha|వంద|వందలు|వెయ్యి|వేలు|లక్ష)\b/i
  );
  if (digitMultiplierMatch) {
    const base = parseFloat(digitMultiplierMatch[1]);
    const mult = NUMBER_WORDS[digitMultiplierMatch[2].toLowerCase()];
    if (Number.isFinite(base) && mult) return base * mult;
  }

  const plainNumberMatch = text.match(/\b([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)\b/);
  if (plainNumberMatch) {
    const parsed = parseFloat(plainNumberMatch[1].replace(/,/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }

  const tokens = text
    .replace(/[.,!?;:()₹]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let total = 0;
  let current = 0;
  let foundNumberWord = false;

  for (const token of tokens) {
    if (token === 'and' || token === 'aur') continue;
    const val = NUMBER_WORDS[token];
    if (val !== undefined) {
      foundNumberWord = true;
      if (val >= 1000) {
        current = (current || 1) * val;
        total += current;
        current = 0;
      } else if (val === 100) {
        current = (current || 1) * 100;
      } else {
        current += val;
      }
    } else if (foundNumberWord) {
      break;
    }
  }

  const spokenTotal = total + current;
  return foundNumberWord && spokenTotal > 0 ? spokenTotal : null;
}

function matchKeywords(text, keywords) {
  const lower = text.toLowerCase();
  const matches = [];
  for (const kw of keywords) {
    const isAscii = /^[\x00-\x7F]+$/.test(kw);
    if (isAscii) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(lower)) matches.push(kw);
    } else if (lower.includes(kw.toLowerCase())) {
      matches.push(kw);
    }
  }
  return matches;
}

function detectTransactionType(text) {
  const paymentMatches = matchKeywords(text, PAYMENT_KEYWORDS);
  if (paymentMatches.length > 0) {
    return {
      type: TRANSACTION_TYPES.PAYMENT,
      confidence: 'high',
      matchedKeywords: paymentMatches,
    };
  }

  const creditMatches = matchKeywords(text, TYPE_KEYWORDS.CREDIT);
  const expenseMatches = matchKeywords(text, TYPE_KEYWORDS.EXPENSE);
  const saleMatches = matchKeywords(text, TYPE_KEYWORDS.SALE);

  if (creditMatches.length > 0) {
    return { type: TRANSACTION_TYPES.CREDIT, confidence: 'high', matchedKeywords: creditMatches };
  }
  if (expenseMatches.length > 0 && saleMatches.length === 0) {
    return { type: TRANSACTION_TYPES.EXPENSE, confidence: 'high', matchedKeywords: expenseMatches };
  }
  if (saleMatches.length > 0 && expenseMatches.length === 0) {
    return { type: TRANSACTION_TYPES.SALE, confidence: 'high', matchedKeywords: saleMatches };
  }
  if (expenseMatches.length > 0 && saleMatches.length > 0) {
    const type =
      expenseMatches.length >= saleMatches.length
        ? TRANSACTION_TYPES.EXPENSE
        : TRANSACTION_TYPES.SALE;
    return {
      type,
      confidence: 'medium',
      matchedKeywords: type === TRANSACTION_TYPES.EXPENSE ? expenseMatches : saleMatches,
    };
  }
  return { type: null, confidence: 'low', matchedKeywords: [] };
}

function cleanCustomerName(candidate) {
  if (!candidate) return '';
  const cleaned = candidate
    .replace(/[.,!?;:₹0-9]/g, '')
    .replace(
      /\b(ko|se|ki|ka|ke|ne|ji|gariki|garu|ku|nundi|variki|owes|borrowed|took|paid|gave|rupees|rs|credit|payment|udhaar|udhar|baaki|baki|appu|sale|expense)\b/gi,
      ''
    )
    .replace(/(को|से|की|का|के|ने|जी|కి|కు|నుండి|గారికి|గారు)/g, '')
    .trim();

  if (!cleaned || cleaned.length < 2) return '';
  if (STOP_NAMES.has(cleaned.toLowerCase())) return '';

  if (/^[a-zA-Z\s]+$/.test(cleaned)) {
    const words = cleaned
      .split(/\s+/)
      .filter((w) => w && !STOP_NAMES.has(w.toLowerCase()))
      .slice(0, 3);
    if (!words.length) return '';
    return words
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return cleaned.split(/\s+/).slice(0, 3).join(' ');
}

export function extractCustomerName(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return '';

  // Subject patterns ("Ramesh owes me 300", "Ramesh paid me 200")
  const subjectPatterns = [
    /^([A-Za-z][A-Za-z\s]{1,25}?)\s+(?:owes\s+me|owes|paid\s+me|paid\s+back|gave\s+me|repaid|settled|borrowed)\b/i,
    /\b([A-Za-z]{2,20})\s+(?:owes\s+me|owes|paid\s+me|gave\s+me|repaid)\b/i,
    /([\u0900-\u097F]{2,20})\s+(?:ने)\b/,
    /([\u0C00-\u0C7F]{2,20})\s+(?:ఇచ్చాడు|ఇచ్చారు|చెల్లించాడు|కట్టాడు)/,
  ];
  for (const pat of subjectPatterns) {
    const match = text.match(pat);
    if (match?.[1]) {
      const name = cleanCustomerName(match[1]);
      if (name) return name;
    }
  }

  const enPatterns = [
    /\b(?:customer|client|buyer|supplier|vendor)\s+([A-Za-z][A-Za-z\s]{1,25}?)(?=\s+(?:for|of|worth|rupees|rs|on|today|$))/i,
    /\b(?:to|from|by)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/,
    /\b(?:to|from)\s+([a-zA-Z]{2,20})\b(?=\s+(?:for|on|credit|udhaar|udhar|rupees|rs|[0-9]|$))/i,
  ];
  for (const pat of enPatterns) {
    const match = text.match(pat);
    if (match?.[1]) {
      const name = cleanCustomerName(match[1]);
      if (name) return name;
    }
  }

  const hiPatterns = [
    /([^\s,0-9]+)\s+(?:ko|se|ka|ki|ke liye)\b/i,
    /([\u0900-\u097F]{2,20})\s+(?:को|से|का|की|के लिए)/,
  ];
  for (const pat of hiPatterns) {
    const match = text.match(pat);
    if (match?.[1]) {
      const name = cleanCustomerName(match[1]);
      if (name) return name;
    }
  }

  const tePatterns = [
    /([^\s,0-9]+)\s+(?:ki|ku|nundi|gariki)\b/i,
    /([\u0C00-\u0C7F]{2,20})\s+(?:కి|కు|నుండి|గారికి)/,
  ];
  for (const pat of tePatterns) {
    const match = text.match(pat);
    if (match?.[1]) {
      const name = cleanCustomerName(match[1]);
      if (name) return name;
    }
  }

  const words = text.split(/\s+/);
  for (let i = 1; i < words.length; i += 1) {
    const w = words[i].replace(/[^a-zA-Z]/g, '');
    if (w.length >= 3 && /^[A-Z][a-z]+$/.test(w) && !STOP_NAMES.has(w.toLowerCase())) {
      return w;
    }
  }

  return '';
}

export function parseTransactionSpeech(transcript, language = 'en-IN') {
  const rawText = String(transcript || '').trim();
  if (!rawText) {
    return {
      isValid: false,
      reason: 'EMPTY_SPEECH',
      rawText: '',
      language,
      type: null,
      amount: null,
      customerName: '',
      description: '',
      notes: '',
      confidence: 'low',
    };
  }

  const amount = extractAmount(rawText);
  const typeResult = detectTransactionType(rawText);
  const customerName = extractCustomerName(rawText);

  if (!amount && !typeResult.type) {
    return {
      isValid: false,
      reason: 'UNCLEAR_SPEECH',
      rawText,
      language,
      type: null,
      amount: null,
      customerName,
      description: rawText,
      notes: rawText,
      confidence: 'low',
    };
  }

  if (!amount) {
    return {
      isValid: false,
      reason: 'MISSING_AMOUNT',
      rawText,
      language,
      type: typeResult.type,
      amount: null,
      customerName,
      description: rawText,
      notes: rawText,
      confidence: 'low',
    };
  }

  const resolvedType = typeResult.type || TRANSACTION_TYPES.SALE;
  const confidence = typeResult.type ? typeResult.confidence : 'medium';

  return {
    isValid: true,
    reason: typeResult.type ? null : 'INFERRED_SALE',
    rawText,
    language,
    type: resolvedType,
    amount: Math.round(amount * 100) / 100,
    customerName,
    description: rawText,
    notes: rawText,
    confidence,
    matchedKeywords: typeResult.matchedKeywords,
  };
}

export function parseConfirmationSpeech(transcript) {
  const text = String(transcript || '').trim().toLowerCase();
  if (!text) return { intent: 'UNCLEAR', matchedKeyword: null };

  const cancelMatches = matchKeywords(text, CANCEL_KEYWORDS);
  if (cancelMatches.length > 0) {
    return { intent: 'CANCEL', matchedKeyword: cancelMatches[0] };
  }
  const confirmMatches = matchKeywords(text, CONFIRM_KEYWORDS);
  if (confirmMatches.length > 0) {
    return { intent: 'CONFIRM', matchedKeyword: confirmMatches[0] };
  }
  return { intent: 'UNCLEAR', matchedKeyword: null };
}
