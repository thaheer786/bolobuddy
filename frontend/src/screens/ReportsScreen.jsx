import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  PieChart,
  TrendingUp,
} from 'lucide-react';
import { MetricCard } from '../components/MetricCard.jsx';
import { formatINR } from '../utils/formatters.js';
import {
  DATE_PRESETS,
  computePeriodSummary,
} from '../utils/transactionEngine.js';

export function ReportsScreen({
  copy,
  transactions = [],
  todaySummary,
  weeklySummary,
  monthlySummary = { sales: 0, expenses: 0, profit: 0, count: 0 },
  overallSummary,
  dailySeries,
  expenseBreakdown,
}) {
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const customSummary = useMemo(() => {
    if (!customStart && !customEnd) return null;
    return computePeriodSummary(transactions, {
      preset: DATE_PRESETS.CUSTOM,
      startDate: customStart,
      endDate: customEnd,
    });
  }, [transactions, customStart, customEnd]);

  const maxDailyValue = Math.max(
    1,
    ...dailySeries.flatMap((d) => [d.sales, d.expenses])
  );

  const maxTrendSale = Math.max(1, ...dailySeries.map((d) => d.sales));

  const profitMargin =
    overallSummary.totalSales > 0
      ? Math.round((overallSummary.estimatedProfit / overallSummary.totalSales) * 100)
      : 0;

  // Build SVG polyline points for the 7-day sales trend
  const trendPoints = useMemo(() => {
    const width = 320;
    const height = 110;
    const padX = 16;
    const padY = 14;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;
    const denom = Math.max(1, dailySeries.length - 1);

    return dailySeries.map((d, idx) => {
      const x = padX + (idx / denom) * innerW;
      const y = height - padY - (d.sales / maxTrendSale) * innerH;
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, ...d };
    });
  }, [dailySeries, maxTrendSale]);

  const polylineStr = trendPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr = trendPoints.length
    ? `${trendPoints[0].x},110 ${polylineStr} ${trendPoints[trendPoints.length - 1].x},110`
    : '';

  const periodCards = [
    { title: copy.reportsScreen.dailySummary, data: todaySummary },
    { title: copy.reportsScreen.weeklySummary, data: weeklySummary },
    { title: copy.reportsScreen.monthlySummary, data: monthlySummary },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
          {copy.reportsScreen.title}
        </h2>
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          {copy.reportsScreen.subtitle}
        </p>
      </div>

      {/* Daily, Weekly & Monthly Summaries */}
      <div className="grid gap-4 lg:grid-cols-3">
        {periodCards.map((card) => (
          <div
            key={card.title}
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <CalendarDays className="h-3 w-3" />
                {card.data.count} {copy.reportsScreen.transactionsCount}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#F8FAF9] p-2.5">
                <span className="text-[10px] font-semibold text-slate-500">
                  {copy.typeLabels.SALE}
                </span>
                <p className="mt-1 text-sm font-extrabold text-emerald-700 sm:text-base">
                  {formatINR(card.data.sales)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F8FAF9] p-2.5">
                <span className="text-[10px] font-semibold text-slate-500">
                  {copy.typeLabels.EXPENSE}
                </span>
                <p className="mt-1 text-sm font-extrabold text-rose-700 sm:text-base">
                  {formatINR(card.data.expenses)}
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50/80 p-2.5">
                <span className="text-[10px] font-semibold text-emerald-800">
                  {copy.reportsScreen.estimatedProfit}
                </span>
                <p className="mt-1 text-sm font-extrabold text-emerald-800 sm:text-base">
                  {formatINR(card.data.profit)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Profit & Overview KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <MetricCard
          label={copy.reportsScreen.estimatedProfit}
          value={formatINR(overallSummary.estimatedProfit ?? overallSummary.netBalance)}
          subtext={`${copy.reportsScreen.profitMargin}: ${profitMargin}%`}
          icon={TrendingUp}
          tone="emerald"
        />
        <MetricCard
          label={copy.typeLabels.SALE}
          value={formatINR(overallSummary.totalSales)}
          subtext={`${overallSummary.count} ${copy.reportsScreen.transactionsCount}`}
          icon={ArrowDownLeft}
          tone="teal"
        />
        <MetricCard
          label={copy.typeLabels.EXPENSE}
          value={formatINR(overallSummary.totalExpenses)}
          icon={ArrowUpRight}
          tone="rose"
        />
      </div>

      {/* Custom Date Range Report */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-sm font-bold text-slate-900">
            {copy.reportsScreen.customSummary}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              aria-label="Start date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F8FAF9] px-3 py-1.5 font-medium text-slate-800"
            />
            <span className="text-slate-400">→</span>
            <input
              type="date"
              aria-label="End date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F8FAF9] px-3 py-1.5 font-medium text-slate-800"
            />
          </div>
        </div>

        {customSummary && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[#F8FAF9] p-3">
              <span className="text-[11px] font-semibold text-slate-500">
                {copy.typeLabels.SALE}
              </span>
              <p className="mt-1 text-base font-extrabold text-emerald-700">
                {formatINR(customSummary.sales)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAF9] p-3">
              <span className="text-[11px] font-semibold text-slate-500">
                {copy.typeLabels.EXPENSE}
              </span>
              <p className="mt-1 text-base font-extrabold text-rose-700">
                {formatINR(customSummary.expenses)}
              </p>
            </div>
            <div className="rounded-2xl bg-emerald-50/80 p-3">
              <span className="text-[11px] font-semibold text-emerald-800">
                {copy.reportsScreen.estimatedProfit}
              </span>
              <p className="mt-1 text-base font-extrabold text-emerald-800">
                {formatINR(customSummary.profit)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAF9] p-3">
              <span className="text-[11px] font-semibold text-slate-500">
                {copy.reportsScreen.transactionsCount}
              </span>
              <p className="mt-1 text-base font-extrabold text-slate-900">
                {customSummary.count}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 7-Day Sales Trend SVG Line Chart */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {copy.reportsScreen.salesTrend}
            </h3>
            <TrendingUp className="h-4 w-4 text-emerald-700" />
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox="0 0 320 120"
              className="h-40 w-full"
              role="img"
              aria-label={copy.reportsScreen.salesTrend}
            >
              <defs>
                <linearGradient id="salesTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#047857" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#047857" stopOpacity="0" />
                </linearGradient>
              </defs>
              {areaStr && (
                <polygon points={areaStr} fill="url(#salesTrendGrad)" />
              )}
              {polylineStr && (
                <polyline
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineStr}
                />
              )}
              {trendPoints.map((pt) => (
                <g key={pt.key}>
                  <circle cx={pt.x} cy={pt.y} r="3.8" fill="#047857" stroke="#fff" strokeWidth="1.5">
                    <title>{`${pt.dateLabel}: ${formatINR(pt.sales)}`}</title>
                  </circle>
                </g>
              ))}
            </svg>
            <div className="mt-1 grid grid-cols-7 text-center text-[11px] font-semibold text-slate-500">
              {dailySeries.map((d) => (
                <span key={d.key}>{d.label}</span>
              ))}
            </div>
          </div>
        </section>

        {/* 7-Day Sales vs Expenses Bar Chart */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              {copy.reportsScreen.salesVsExpenses}
            </h3>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                {copy.typeLabels.SALE}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-400" />
                {copy.typeLabels.EXPENSE}
              </span>
            </div>
          </div>

          <div className="grid h-44 grid-cols-7 items-end gap-2 border-b border-slate-100 pb-3 sm:gap-3">
            {dailySeries.map((day) => {
              const saleHeight = Math.round((day.sales / maxDailyValue) * 100);
              const expHeight = Math.round((day.expenses / maxDailyValue) * 100);
              return (
                <div
                  key={day.key}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <div className="flex h-32 w-full items-end justify-center gap-1">
                    <div
                      title={`${day.dateLabel} Sales: ${formatINR(day.sales)}`}
                      style={{ height: `${Math.max(saleHeight, day.sales > 0 ? 8 : 2)}%` }}
                      className="w-3 rounded-t-md bg-emerald-600 transition-all sm:w-4"
                    />
                    <div
                      title={`${day.dateLabel} Expenses: ${formatINR(day.expenses)}`}
                      style={{
                        height: `${Math.max(expHeight, day.expenses > 0 ? 8 : 2)}%`,
                      }}
                      className="w-3 rounded-t-md bg-rose-400 transition-all sm:w-4"
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Expense Breakdown */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-12">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {copy.reportsScreen.expenseBreakdown}
            </h3>
            <PieChart className="h-4 w-4 text-slate-400" />
          </div>

          {expenseBreakdown.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              {copy.reportsScreen.noExpenses}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {expenseBreakdown.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {item.category}
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatINR(item.amount)}{' '}
                      <span className="font-medium text-slate-400">
                        ({item.percentage}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${Math.max(item.percentage, 4)}%` }}
                      className="h-full rounded-full bg-emerald-600 transition-all"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
