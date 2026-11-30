const CUSTOMERS_KEY = 'bolobuddy_customers_v1';

export function getSampleCustomers() {
  const now = Date.now();
  const day = 86400 * 1000;
  return [
    {
      id: 'cust-1',
      name: 'Ramesh Kumar',
      phone: '+91 98480 11223',
      note: 'Regular grocery customer — Street 4',
      createdAt: new Date(now - 6 * day).toISOString(),
    },
    {
      id: 'cust-2',
      name: 'Priya Sharma',
      phone: '+91 99123 44556',
      note: 'Daily milk & essentials',
      createdAt: new Date(now - 5 * day).toISOString(),
    },
    {
      id: 'cust-3',
      name: 'Suresh Reddy',
      phone: '+91 97001 77889',
      note: 'Monthly credit khata',
      createdAt: new Date(now - 4 * day).toISOString(),
    },
    {
      id: 'cust-4',
      name: 'Lakshmi Devi',
      phone: '+91 94402 33445',
      note: 'Tea stall supplies',
      createdAt: new Date(now - 2 * day).toISOString(),
    },
  ];
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cust-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadCustomers() {
  if (typeof window === 'undefined') return getSampleCustomers();
  try {
    const raw = window.localStorage.getItem(CUSTOMERS_KEY);
    if (raw === null) {
      const seed = getSampleCustomers();
      window.localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistCustomers(customers) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
}

export function createCustomerRecord({ name, phone = '', note = '' }) {
  return {
    id: generateId(),
    name: String(name || '').trim(),
    phone: String(phone || '').trim(),
    note: String(note || '').trim(),
    createdAt: new Date().toISOString(),
  };
}
