import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  Mic,
  PlusCircle,
  Receipt,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { MetricCard } from '../components/MetricCard.jsx';
import { TransactionRow } from '../components/TransactionRow.jsx';
import { formatINR } from '../utils/formatters.js';

export function DashboardScreen({
  copy,
  shopProfile,
  todaySummary,
  overallSummary,
  recentTransactions,
  onNavigate,
  onOpenManualTransaction,
  onOpenAddCustomer,
}) {
  const quickActions = [
    {
      label: copy.dashboardScreen.addSale,
      icon: ArrowDownLeft,
      tone: 'border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100',
      onClick: () => onOpenManualTransaction({ type: 'SALE' }),
    },
    {
      label: copy.dashboardScreen.addExpense,
      icon: ArrowUpRight,
      tone: 'border-rose-200 bg-rose-50/80 text-rose-800 hover:bg-rose-100',
      onClick: () => onOpenManualTransaction({ type: 'EXPENSE' }),
    },
    {
      label: copy.dashboardScreen.addCredit,
      icon: Clock,
      tone: 'border-amber-200 bg-amber-50/80 text-amber-900 hover:bg-amber-100',
      onClick: () => onOpenManualTransaction({ type: 'CREDIT' }),
    },
    {
      label: copy.dashboardScreen.addPayment,
      icon: Receipt,
      tone: 'border-teal-200 bg-teal-50/80 text-teal-900 hover:bg-teal-100',
      onClick: () => onOpenManualTransaction({ type: 'PAYMENT' }),
    },
    {
      label: copy.dashboardScreen.addCustomer,
      icon: UserPlus,
      tone: 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50',
      onClick: onOpenAddCustomer,
    },
    {
      label: copy.dashboardScreen.viewReports,
      icon: BarChart3,
      tone: 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50',
      onClick: () => onNavigate('reports'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Prominent Talk to BoloBuddy Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-50 backdrop-blur-xs">
              {shopProfile?.shopName}
            </span>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {copy.dashboardScreen.welcome}
            </h2>
            <p className="max-w-xl text-sm text-emerald-100">
              {copy.dashboardScreen.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className="inline-flex shrink-0 items-center justify-center gap-3 rounded-2xl bg-white px-6 py-4 text-base font-bold text-emerald-800 shadow-md transition hover:bg-emerald-50 active:scale-[0.98]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <Mic className="h-5 w-5" />
            </span>
            <div className="text-left">
              <span className="block leading-tight">
                {copy.dashboardScreen.talkButton}
              </span>
              <span className="block text-[11px] font-medium text-emerald-700/80">
                EN • हिन्दी • తెలుగు
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* 4 Key Metrics Grid */}
      <section aria-label="Today's summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MetricCard
          label={copy.dashboardScreen.todaySales}
          value={formatINR(todaySummary.sales)}
          subtext={`${todaySummary.count} ${copy.reportsScreen.transactionsCount}`}
          icon={ArrowDownLeft}
          tone="emerald"
        />
        <MetricCard
          label={copy.dashboardScreen.todayExpenses}
          value={formatINR(todaySummary.expenses)}
          icon={ArrowUpRight}
          tone="rose"
        />
        <MetricCard
          label={copy.dashboardScreen.estimatedProfit}
          value={formatINR(todaySummary.profit)}
          icon={TrendingUp}
          tone="teal"
        />
        <MetricCard
          label={copy.dashboardScreen.pendingCredit}
          value={formatINR(overallSummary.pendingCredit ?? overallSummary.totalCredit)}
          icon={Clock}
          tone="amber"
        />
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {copy.dashboardScreen.quickActions}
          </h3>
          <button
            type="button"
            onClick={() => onOpenManualTransaction()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{copy.buttons.manualEntry}</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${action.tone}`}
              >
                <Icon className="h-4 w-4" />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Transactions */}
      <section aria-label="Recent transactions" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {copy.dashboardScreen.recentTransactions}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
          >
            <span>{copy.dashboardScreen.viewAll}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            {copy.transactionsScreen.noResults}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {recentTransactions.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} copy={copy} compact />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
