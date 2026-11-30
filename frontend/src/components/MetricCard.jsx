export function MetricCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'emerald',
}) {
  const styles = {
    emerald: {
      iconWrap: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      valueText: 'text-slate-900',
    },
    rose: {
      iconWrap: 'bg-rose-50 text-rose-700 border-rose-100',
      valueText: 'text-slate-900',
    },
    amber: {
      iconWrap: 'bg-amber-50 text-amber-700 border-amber-100',
      valueText: 'text-amber-800',
    },
    teal: {
      iconWrap: 'bg-teal-50 text-teal-700 border-teal-100',
      valueText: 'text-emerald-800',
    },
  };

  const activeStyle = styles[tone] || styles.emerald;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-slate-300/80 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 sm:text-sm">
          {label}
        </span>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${activeStyle.iconWrap}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <p
        className={`mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl ${activeStyle.valueText}`}
      >
        {value}
      </p>
      {subtext && (
        <p className="mt-1 text-xs font-medium text-slate-400">{subtext}</p>
      )}
    </div>
  );
}
