import { useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Search } from 'lucide-react';
import { TransactionRow } from '../components/TransactionRow.jsx';
import {
  DATE_PRESETS,
  filterTransactions,
} from '../utils/transactionEngine.js';

const TYPE_FILTERS = ['ALL', 'SALE', 'EXPENSE', 'CREDIT', 'PAYMENT'];
const DATE_FILTERS = [
  DATE_PRESETS.ALL,
  DATE_PRESETS.TODAY,
  DATE_PRESETS.YESTERDAY,
  DATE_PRESETS.THIS_WEEK,
  DATE_PRESETS.THIS_MONTH,
  DATE_PRESETS.CUSTOM,
];

export function TransactionsScreen({
  transactions,
  copy,
  isLoading,
  onDelete,
  onSettleCredit,
  onOpenManualTransaction,
}) {
  const [filterType, setFilterType] = useState('ALL');
  const [dateFilter, setDateFilter] = useState(DATE_PRESETS.ALL);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, {
        type: filterType,
        preset: dateFilter,
        startDate,
        endDate,
        searchQuery,
        sortOrder,
      }),
    [transactions, filterType, dateFilter, startDate, endDate, searchQuery, sortOrder]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {copy.transactionsScreen.title}
          </h2>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">
            {copy.transactionsScreen.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenManualTransaction()}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>{copy.transactionsScreen.addTransaction}</span>
        </button>
      </div>

      {/* Filters, Date Range, Sort & Search */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Type Pills */}
          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((type) => {
              const active = filterType === type;
              const label =
                type === 'ALL'
                  ? copy.transactionsScreen.all
                  : copy.typeLabels[type];
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilterType(type)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'border border-slate-200 bg-[#F8FAF9] text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.transactionsScreen.searchPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAF9] py-2 pr-3 pl-9 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAF9] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-emerald-700" />
              <span>
                {sortOrder === 'newest'
                  ? copy.transactionsScreen.sortNewest
                  : copy.transactionsScreen.sortOldest}
              </span>
            </button>
          </div>
        </div>

        {/* Date Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {DATE_FILTERS.map((df) => {
            const active = dateFilter === df;
            return (
              <button
                key={df}
                type="button"
                onClick={() => setDateFilter(df)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                {copy.transactionsScreen[df]}
              </button>
            );
          })}
          <span className="ml-auto text-xs font-semibold text-slate-400">
            {filtered.length}
          </span>
        </div>

        {/* Custom Date Range Pickers */}
        {dateFilter === DATE_PRESETS.CUSTOM && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F8FAF9] p-3 text-xs">
            <label className="flex items-center gap-2 font-semibold text-slate-600">
              <span>From</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800"
              />
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-600">
              <span>To</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800"
              />
            </label>
          </div>
        )}
      </div>

      {/* Transaction List */}
      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm font-medium text-slate-500">
          {copy.transactionsScreen.noResults}
        </div>
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((tx) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              copy={copy}
              onDelete={onDelete}
              onSettleCredit={onSettleCredit}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
