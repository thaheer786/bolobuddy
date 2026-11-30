/**
 * Reusable multilingual transaction & query intent parser for BoloBuddy.
 * Supports SALE, EXPENSE, CREDIT, PAYMENT, QUERY, and CANCEL across
 * English (en-IN), Hindi (hi-IN), and Telugu (te-IN).
 * Never guesses missing amounts or missing credit/payment customer names.
 */

export const TRANSACTION_TYPES = Object.freeze({
  SALE: 'SALE',
  EXPENSE: 'EXPENSE',
  CREDIT: 'CREDIT',
  PAYMENT: 'PAYMENT',
});

export const INTENTS = Object.freeze({
  SALE: 'SALE',
  EXPENSE: 'EXPENSE',
  CREDIT: 'CREDIT',
  PAYMENT: 'PAYMENT',
  QUERY: 'QUERY',
  CANCEL: 'CANCEL',
});

export const QUERY_TYPES = Object.freeze({
  TODAY_SALES: 'TODAY_SALES',
  WEEKLY_SALES: 'WEEKLY_SALES',
  MONTHLY_SALES: 'MONTHLY_SALES',
  TODAY_EXPENSES: 'TODAY_EXPENSES',
  WEEKLY_EXPENSES: 'WEEKLY_EXPENSES',
  MONTHLY_EXPENSES: 'MONTHLY_EXPENSES',
  ESTIMATED_PROFIT: 'ESTIMATED_PROFIT',
  PENDING_CREDIT: 'PENDING_CREDIT',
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

const CANCEL_COMMAND_PHRASES = [
  'cancel this transaction', 'cancel transaction', 'cancel it', 'cancel',
  'abort transaction', 'discard transaction', 'never mind', 'nevermind',
  'रद्द करो', 'रद्द करें', 'लेन-देन रद्द करो', 'कैंसल करो', 'कैंसल',
  'రద్దు చేయి', 'రద్దు చేయండి', 'క్యాన్సిల్', 'వద్దు ఆపు',
];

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
  'rice', 'sugar', 'oil', 'tea', 'coffee', 'bread', 'flour', 'atta', 'dal', 'vegetables',
  'fruits', 'snacks', 'medicine', 'medicines', 'stationery', 'recharge', 'internet',
  'water', 'gas', 'rent', 'bill', 'electricity', 'transport', 'transportation', 'delivery',
  'petrol', 'diesel', 'salary', 'wholesale', 'stock', 'customer', 'someone', 'anyone',
  'रुपये', 'रुपए', 'रुपया', 'नकद', 'उधार', 'खर्च', 'बिक्री', 'आज', 'बिल', 'किराया', 'सामान',
  'రూపాయలు', 'రూపాయి', 'నగదు', 'అప్పు', 'ఖర్చు', 'అమ్మకం', 'ఈరోజు', 'బిల్లు', 'అద్దె', 'సరుకులు',
]);

export function normalizeSpeechText(text) {
  return String(text || '')
    .replace(/[०-९౦-౯]/g, (ch) => DIGIT_MAP[ch] ?? ch)
    .replace(/\s+/g, ' ')
    .trim();
}

export const normalizeDigits = normalizeSpeechText;

export function extractAmount(rawText) {
  const text = normalizeSpeechText(rawText).toLowerCase();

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

function detectCancelIntent(text) {
  const cleaned = normalizeSpeechText(text)
    .toLowerCase()
    .replace(/[.,!?;:]/g, '');

  return CANCEL_COMMAND_PHRASES.some((phrase) => {
    const isAscii = /^[\x00-\x7F]+$/.test(phrase);
    if (isAscii) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(cleaned);
    }
    return cleaned.includes(phrase.toLowerCase());
  });
}

function detectQueryIntent(text) {
  const lower = normalizeSpeechText(text).toLowerCase();

  const isQuestionPhrase =
    /\b(how much|what is|what are|what's|whats|tell me|show me|total|kitna|kitni|entha|ela)\b/i.test(lower) ||
    /(कितना|कितनी|कितने|बताओ|बताइए|ఎంత|చెప్పు|చెప్పండి)/.test(lower) ||
    lower.endsWith('?');

  if (!isQuestionPhrase) return null;

  const isWeekly = /\b(week|weekly|7 days|seven days|hafta|hafte|vaaram)\b/i.test(lower) || /(सप्ताह|हफ्ते|వారం)/.test(lower);
  const isMonthly = /\b(month|monthly|mahina|mahine|nela)\b/i.test(lower) || /(महीना|महीने|నెల)/.test(lower);

  if (/\b(profit|margin|munafa|labh|laabham)\b/i.test(lower) || /(मुनाफा|लाभ|లాభం)/.test(lower)) {
    return QUERY_TYPES.ESTIMATED_PROFIT;
  }

  if (
    /\b(credit|udhaar|udhar|baaki|baki|pending|owe|owes|appu)\b/i.test(lower) ||
    /(उधार|बाकी|అప్పు|బాకీ)/.test(lower)
  ) {
    return QUERY_TYPES.PENDING_CREDIT;
  }

  if (
    /\b(spend|spent|expense|expenses|kharch|kharcha|kharchu)\b/i.test(lower) ||
    /(खर्च|खर्चा|ఖర్చు)/.test(lower)
  ) {
    if (isWeekly) return QUERY_TYPES.WEEKLY_EXPENSES;
    if (isMonthly) return QUERY_TYPES.MONTHLY_EXPENSES;
    return QUERY_TYPES.TODAY_EXPENSES;
  }

  if (
    /\b(sell|sold|sale|sales|bikri|becha|ammanu|ammakam)\b/i.test(lower) ||
    /(बिक्री|बेचा|అమ్మకం|అమ్మాను|అమ్మకాలు)/.test(lower)
  ) {
    if (isWeekly) return QUERY_TYPES.WEEKLY_SALES;
    if (isMonthly) return QUERY_TYPES.MONTHLY_SALES;
    return QUERY_TYPES.TODAY_SALES;
  }

  return null;
}

function detectTransactionType(text) {
  // Check PAYMENT first ("Ramesh paid me 200", "payment from Ramesh", etc.)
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
  const text = normalizeSpeechText(rawText);
  if (!text) return '';

  // Subject patterns ("Ramesh owes me 300", "Ramesh paid me 200", "रमेश ने 200 दिए")
  const subjectPatterns = [
    /^([A-Za-z][A-Za-z\s]{1,25}?)\s+(?:owes\s+me|owes|paid\s+me|paid\s+back|gave\s+me|repaid|settled|borrowed|took)\b/i,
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

export function extractDescription(rawText) {
  const text = normalizeSpeechText(rawText);
  if (!text) return '';

  const enItemMatch = text.match(
    /\b(?:sold|bought|purchased|spent\s+(?:[0-9.,]+\s*(?:rupees|rs|₹)?\s*)?on|paid\s+(?:[0-9.,]+\s*(?:rupees|rs|₹)?\s*)?for|for)\s+([a-zA-Z][a-zA-Z\s&]{2,40}?)(?=\s+(?:to|from|for|worth|at|of|₹|rs|rupees|[0-9]|$)|[.,!?]|$)/i
  );
  if (enItemMatch?.[1]) {
    const candidate = enItemMatch[1].trim();
    if (
      (candidate && !STOP_NAMES.has(candidate.toLowerCase())) ||
      /^(groceries|transportation|electricity bill|milk|rice)$/i.test(candidate)
    ) {
      return candidate;
    }
  }

  const onForMatch = text.match(/\b(?:on|for)\s+([a-zA-Z\s]{3,35}?)(?=[.,!?]|$)/i);
  if (onForMatch?.[1]) {
    const cleaned = onForMatch[1]
      .replace(/\b([0-9]+|rupees|rs|inr|today)\b/gi, '')
      .trim();
    if (cleaned.length >= 3) return cleaned;
  }

  return text;
}

/**
 * Main transaction & voice command parser.
 */
export function parseTransactionSpeech(transcript, language = 'en-IN') {
  const rawText = normalizeSpeechText(transcript);
  if (!rawText) {
    return {
      isValid: false,
      reason: 'EMPTY_SPEECH',
      intent: null,
      queryType: null,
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

  const queryType = detectQueryIntent(rawText);
  if (queryType) {
    return {
      isValid: true,
      reason: null,
      intent: INTENTS.QUERY,
      queryType,
      rawText,
      language,
      type: null,
      amount: null,
      customerName: '',
      description: rawText,
      notes: rawText,
      confidence: 'high',
    };
  }

  if (detectCancelIntent(rawText)) {
    return {
      isValid: true,
      reason: null,
      intent: INTENTS.CANCEL,
      queryType: null,
      rawText,
      language,
      type: null,
      amount: null,
      customerName: '',
      description: rawText,
      notes: rawText,
      confidence: 'high',
    };
  }

  const amount = extractAmount(rawText);
  const typeResult = detectTransactionType(rawText);
  const customerName = extractCustomerName(rawText);
  const description = extractDescription(rawText);

  if (!amount && !typeResult.type) {
    return {
      isValid: false,
      reason: 'UNCLEAR_SPEECH',
      intent: null,
      queryType: null,
      rawText,
      language,
      type: null,
      amount: null,
      customerName,
      description,
      notes: rawText,
      confidence: 'low',
    };
  }

  if (!typeResult.type) {
    return {
      isValid: false,
      reason: 'UNCLEAR_INTENT',
      intent: null,
      queryType: null,
      rawText,
      language,
      type: null,
      amount: Math.round(amount * 100) / 100,
      customerName,
      description,
      notes: rawText,
      confidence: 'low',
    };
  }

  if (amount === null || amount === undefined || amount <= 0) {
    return {
      isValid: false,
      reason: 'MISSING_AMOUNT',
      intent: typeResult.type,
      queryType: null,
      rawText,
      language,
      type: typeResult.type,
      amount: null,
      customerName,
      description,
      notes: rawText,
      confidence: 'low',
    };
  }

  // Require customerName for both CREDIT and PAYMENT (never guess!)
  if (
    (typeResult.type === TRANSACTION_TYPES.CREDIT ||
      typeResult.type === TRANSACTION_TYPES.PAYMENT) &&
    !customerName
  ) {
    return {
      isValid: false,
      reason: 'MISSING_CUSTOMER',
      intent: typeResult.type,
      queryType: null,
      rawText,
      language,
      type: typeResult.type,
      amount: Math.round(amount * 100) / 100,
      customerName: '',
      description,
      notes: rawText,
      confidence: 'medium',
    };
  }

  return {
    isValid: true,
    reason: null,
    intent: typeResult.type,
    queryType: null,
    rawText,
    language,
    type: typeResult.type,
    amount: Math.round(amount * 100) / 100,
    customerName,
    description: description || rawText,
    notes: description && description !== rawText ? `${description} (${rawText})` : rawText,
    confidence: typeResult.confidence,
    matchedKeywords: typeResult.matchedKeywords,
  };
}

export function parseConfirmationSpeech(transcript) {
  const text = normalizeSpeechText(transcript).toLowerCase();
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

export function buildQueryAnswer({
  queryType,
  language = 'en-IN',
  todaySummary,
  weeklySummary,
  monthlySummary,
  overallSummary,
  formatCurrency,
}) {
  const fmt = formatCurrency || ((v) => `₹${Number(v || 0).toLocaleString('en-IN')}`);
  const sales = fmt(todaySummary?.sales || 0);
  const weeklySales = fmt(weeklySummary?.sales || 0);
  const monthlySales = fmt(monthlySummary?.sales || 0);
  const expenses = fmt(todaySummary?.expenses || 0);
  const weeklyExpenses = fmt(weeklySummary?.expenses || 0);
  const monthlyExpenses = fmt(monthlySummary?.expenses || 0);
  const profit = fmt(todaySummary?.profit || 0);
  const credit = fmt(overallSummary?.pendingCredit ?? overallSummary?.totalCredit ?? 0);
  const creditCustomersCount = overallSummary?.creditCustomers?.length || 0;

  if (language === 'hi-IN') {
    if (queryType === QUERY_TYPES.TODAY_SALES) return `आज की कुल बिक्री ${sales} है।`;
    if (queryType === QUERY_TYPES.WEEKLY_SALES) return `इस सप्ताह की कुल बिक्री ${weeklySales} है।`;
    if (queryType === QUERY_TYPES.MONTHLY_SALES) return `इस महीने की कुल बिक्री ${monthlySales} है।`;
    if (queryType === QUERY_TYPES.TODAY_EXPENSES) return `आज का कुल खर्च ${expenses} है।`;
    if (queryType === QUERY_TYPES.WEEKLY_EXPENSES) return `इस सप्ताह का कुल खर्च ${weeklyExpenses} है।`;
    if (queryType === QUERY_TYPES.MONTHLY_EXPENSES) return `इस महीने का कुल खर्च ${monthlyExpenses} है।`;
    if (queryType === QUERY_TYPES.ESTIMATED_PROFIT) return `आज का अनुमानित लाभ ${profit} है।`;
    if (queryType === QUERY_TYPES.PENDING_CREDIT) {
      return `${creditCustomersCount} ग्राहकों पर कुल ${credit} उधार बाकी है।`;
    }
  }

  if (language === 'te-IN') {
    if (queryType === QUERY_TYPES.TODAY_SALES) return `ఈరోజు మొత్తం అమ్మకాలు ${sales}.`;
    if (queryType === QUERY_TYPES.WEEKLY_SALES) return `ఈ వారం మొత్తం అమ్మకాలు ${weeklySales}.`;
    if (queryType === QUERY_TYPES.MONTHLY_SALES) return `ఈ నెల మొత్తం అమ్మకాలు ${monthlySales}.`;
    if (queryType === QUERY_TYPES.TODAY_EXPENSES) return `ఈరోజు మొత్తం ఖర్చులు ${expenses}.`;
    if (queryType === QUERY_TYPES.WEEKLY_EXPENSES) return `ఈ వారం మొత్తం ఖర్చులు ${weeklyExpenses}.`;
    if (queryType === QUERY_TYPES.MONTHLY_EXPENSES) return `ఈ నెల మొత్తం ఖర్చులు ${monthlyExpenses}.`;
    if (queryType === QUERY_TYPES.ESTIMATED_PROFIT) return `ఈరోజు అంచనా లాభం ${profit}.`;
    if (queryType === QUERY_TYPES.PENDING_CREDIT) {
      return `${creditCustomersCount} మంది కస్టమర్ల వద్ద మొత్తం ${credit} అప్పు బాకీ ఉంది.`;
    }
  }

  if (queryType === QUERY_TYPES.TODAY_SALES) return `Your total sales today are ${sales}.`;
  if (queryType === QUERY_TYPES.WEEKLY_SALES) return `Your total sales this week are ${weeklySales}.`;
  if (queryType === QUERY_TYPES.MONTHLY_SALES) return `Your total sales this month are ${monthlySales}.`;
  if (queryType === QUERY_TYPES.TODAY_EXPENSES) return `Your total expenses today are ${expenses}.`;
  if (queryType === QUERY_TYPES.WEEKLY_EXPENSES) return `Your total expenses this week are ${weeklyExpenses}.`;
  if (queryType === QUERY_TYPES.MONTHLY_EXPENSES) return `Your total expenses this month are ${monthlyExpenses}.`;
  if (queryType === QUERY_TYPES.ESTIMATED_PROFIT) return `Your estimated profit today is ${profit}.`;
  if (queryType === QUERY_TYPES.PENDING_CREDIT) {
    return `Your customers have ${credit} in outstanding credit across ${creditCustomersCount} ${
      creditCustomersCount === 1 ? 'customer' : 'customers'
    }.`;
  }

  return `Today's sales are ${sales}, expenses are ${expenses}, and pending credit is ${credit}.`;
}
