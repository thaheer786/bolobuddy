import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Phone,
  Plus,
  Search,
  User,
  UserPlus,
} from 'lucide-react';
import { TransactionRow } from '../components/TransactionRow.jsx';
import { formatINR } from '../utils/formatters.js';

export function CustomersScreen({
  customers,
  copy,
  onOpenAddCustomer,
  onOpenManualTransaction,
  onSettleCredit,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const activeCustomer = useMemo(() => {
    if (!filtered.length) return null;
    return filtered.find((c) => c.id === selectedId) || filtered[0];
  }, [filtered, selectedId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {copy.customersScreen.title}
          </h2>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">
            {copy.customersScreen.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddCustomer}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 sm:text-sm"
        >
          <UserPlus className="h-4 w-4" />
          <span>{copy.customersScreen.addCustomer}</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={copy.customersScreen.searchPlaceholder}
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-xs text-slate-900 shadow-2xs outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 sm:text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {copy.customersScreen.noCustomers}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Customer Cards List */}
          <div className="space-y-2.5 lg:col-span-5">
            {filtered.map((customer) => {
              const selected = activeCustomer?.id === customer.id;
              const hasCredit = customer.outstandingCredit > 0;
              return (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => setSelectedId(customer.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                      : 'border-slate-200/80 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${
                        selected
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {customer.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {customer.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                        <Phone className="h-3 w-3 shrink-0" />
                        <span>{customer.phone || 'No phone'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {hasCredit ? (
                      <>
                        <p className="text-sm font-extrabold text-amber-700">
                          {formatINR(customer.outstandingCredit)}
                        </p>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700">
                          <Clock className="h-2.5 w-2.5" />
                          {copy.typeLabels.CREDIT}
                        </span>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        {copy.customersScreen.settled}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Customer Detail & Payment History */}
          {activeCustomer && (
            <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-white">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {activeCustomer.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {activeCustomer.phone || '—'}
                      {activeCustomer.note ? ` • ${activeCustomer.note}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start">
                  {activeCustomer.outstandingCredit > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenManualTransaction({
                          type: 'PAYMENT',
                          customerName: activeCustomer.name,
                          amount: activeCustomer.outstandingCredit,
                          description: `Credit payment from ${activeCustomer.name}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{copy.customersScreen.recordPayment}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onOpenManualTransaction({
                        type: 'CREDIT',
                        customerName: activeCustomer.name,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{copy.customersScreen.addCreditForCustomer}</span>
                  </button>
                </div>
              </div>

              {/* Balances: Total Credit Given, Payments Received, Outstanding Balance */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <span className="text-xs font-semibold text-slate-600">
                    {copy.customersScreen.totalCreditGiven}
                  </span>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">
                    {formatINR(activeCustomer.totalCredit)}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50/70 p-3.5">
                  <span className="text-xs font-semibold text-emerald-900">
                    {copy.customersScreen.paidTotal}
                  </span>
                  <p className="mt-1 text-xl font-extrabold text-emerald-800">
                    {formatINR(activeCustomer.totalPaid)}
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50/70 p-3.5">
                  <span className="text-xs font-semibold text-amber-900">
                    {copy.customersScreen.outstanding}
                  </span>
                  <p className="mt-1 text-xl font-extrabold text-amber-800">
                    {formatINR(activeCustomer.outstandingCredit)}
                  </p>
                </div>
              </div>

              {/* Payment & Credit History */}
              <div>
                <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                  {copy.customersScreen.paymentHistory}
                </h4>
                {activeCustomer.history.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    {copy.customersScreen.noHistory}
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {activeCustomer.history.map((tx) => (
                      <TransactionRow
                        key={tx.id}
                        tx={tx}
                        copy={copy}
                        onSettleCredit={onSettleCredit}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
