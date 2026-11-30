import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { validateTransaction } from '../utils/transactionEngine.js';

const TYPES = ['SALE', 'EXPENSE', 'CREDIT', 'PAYMENT'];

export function ManualEntryModal({
  isOpen,
  initialData,
  transactions = [],
  copy,
  onClose,
  onSave,
}) {
  const [type, setType] = useState('SALE');
  const [amount, setAmount] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setType(initialData?.type || 'SALE');
    setAmount(initialData?.amount ? String(initialData.amount) : '');
    setCustomerName(initialData?.customerName || '');
    setDescription(initialData?.description || initialData?.notes || '');
    setError('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const requiresCustomer = type === 'CREDIT' || type === 'PAYMENT';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    const resolvedDescription =
      description.trim() ||
      (amount ? `${copy.typeLabels[type]} ₹${amount}` : '');

    const payload = {
      type,
      amount: Number(amount),
      customerName: customerName.trim(),
      description: resolvedDescription,
      notes: resolvedDescription,
      source: initialData?.source || 'manual',
    };

    const validation = validateTransaction(payload, transactions);
    if (!validation.valid) {
      setError(validation.message);
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || copy.errors.saveFailed);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-entry-title"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="manual-entry-title" className="text-lg font-bold text-slate-900">
            {copy.buttons.manualEntry}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.buttons.close}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">
              {copy.fields.type}
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TYPES.map((t) => {
                const selected = type === t;
                const activeTone =
                  t === 'SALE'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : t === 'EXPENSE'
                      ? 'border-rose-500 bg-rose-50 text-rose-800'
                      : t === 'CREDIT'
                        ? 'border-amber-500 bg-amber-50 text-amber-900'
                        : 'border-teal-600 bg-teal-50 text-teal-900';
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${
                      selected
                        ? activeTone
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {copy.typeLabels[t]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-amount"
              className="block text-xs font-bold uppercase tracking-wide text-slate-500"
            >
              {copy.fields.amount}
            </label>
            <input
              id="tx-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 250"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label
              htmlFor="tx-customer"
              className="block text-xs font-bold uppercase tracking-wide text-slate-500"
            >
              {copy.fields.customer}
              {requiresCustomer && <span className="ml-1 text-rose-600">*</span>}
            </label>
            <input
              id="tx-customer"
              type="text"
              required={requiresCustomer}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={copy.fields.customerPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label
              htmlFor="tx-notes"
              className="block text-xs font-bold uppercase tracking-wide text-slate-500"
            >
              {copy.fields.notes}
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={copy.fields.notesPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copy.buttons.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
            >
              {copy.buttons.saveManual}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
