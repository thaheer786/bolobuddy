import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Mic,
  PenLine,
  Receipt,
  Trash2,
} from 'lucide-react';
import { formatINR, formatTimestamp } from '../utils/formatters.js';

const TYPE_META = {
  SALE: {
    icon: ArrowDownLeft,
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amount: 'text-emerald-700',
    prefix: '+',
  },
  EXPENSE: {
    icon: ArrowUpRight,
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    amount: 'text-rose-700',
    prefix: '-',
  },
  CREDIT: {
    icon: Clock,
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    amount: 'text-amber-700',
    prefix: '',
  },
  PAYMENT: {
    icon: Receipt,
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    amount: 'text-teal-700',
    prefix: '+',
  },
};

const STATUS_BADGE = {
  CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  pending: 'bg-amber-50 text-amber-800 border-amber-200/70',
  settled: 'bg-teal-50 text-teal-800 border-teal-200/70',
};

export function TransactionRow({
  tx,
  copy,
  onDelete,
  onSettleCredit,
  compact = false,
}) {
  const meta = TYPE_META[tx.type] || TYPE_META.SALE;
  const Icon = meta.icon;
  const statusKey = tx.status || 'CONFIRMED';
  const desc = tx.description || tx.notes;

  return (
    <li className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/80 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 rounded-xl border p-2.5 ${meta.badge}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-bold text-slate-900">
              {tx.customerName || copy.typeLabels[tx.type]}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
            >
              {copy.typeLabels[tx.type]}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                STATUS_BADGE[statusKey] || STATUS_BADGE.CONFIRMED
              }`}
            >
              {copy.statusLabels[statusKey] || copy.statusLabels.CONFIRMED}
            </span>
            {!compact && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                {tx.source === 'voice' ? (
                  <Mic className="h-2.5 w-2.5" />
                ) : (
                  <PenLine className="h-2.5 w-2.5" />
                )}
                {tx.source === 'voice' ? 'Voice' : 'Manual'}
              </span>
            )}
          </div>
          {desc && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-600">{desc}</p>
          )}
          <p className="mt-1 text-[11px] font-medium text-slate-400">
            {formatTimestamp(tx.createdAt)}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
        <span className={`text-lg font-extrabold ${meta.amount}`}>
          {meta.prefix}
          {formatINR(tx.amount)}
        </span>

        {!compact && (
          <div className="flex items-center gap-1.5">
            {tx.type === 'CREDIT' && onSettleCredit && (
              <button
                type="button"
                onClick={() => onSettleCredit(tx)}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{copy.buttons.settle}</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(tx.id)}
                aria-label={copy.buttons.delete}
                title={copy.buttons.delete}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
