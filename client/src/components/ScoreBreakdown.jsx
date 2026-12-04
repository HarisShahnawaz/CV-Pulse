import { AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';

const PRIORITY_STYLES = {
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-slate-100 text-slate-700 border-slate-200',
};

function barColor(ratio) {
  if (ratio >= 0.75) return 'bg-emerald-500';
  if (ratio >= 0.5) return 'bg-blue-600';
  if (ratio >= 0.3) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function ScoreBreakdown({ report }) {
  if (!report) return null;

  const sortedFixes = [...(report.fixes || [])].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return (order[a.priority] ?? 1) - (order[b.priority] ?? 1);
  });

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Category Breakdown
        </h2>
        <div className="space-y-4">
          {report.breakdown?.map((item) => {
            const ratio = item.max > 0 ? item.score / item.max : 0;
            const pct = Math.min(100, Math.round(ratio * 100));
            return (
              <div key={item.category}>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {item.category}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    {item.score} / {item.max}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor(
                      ratio
                    )}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {item.notes && (
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    {item.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {sortedFixes.length > 0 && (
        <section className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Wrench className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Prioritized Fixes
            </h2>
          </div>
          <ul className="space-y-2.5">
            {sortedFixes.map((fix, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-100"
              >
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide border shrink-0 mt-0.5 ${
                    PRIORITY_STYLES[fix.priority] || PRIORITY_STYLES.medium
                  }`}
                >
                  {fix.priority}
                </span>
                <span className="text-sm text-slate-700 leading-relaxed">
                  {fix.text}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">Strengths</h2>
          </div>
          <ul className="space-y-2">
            {report.strengths?.map((item, idx) => (
              <li
                key={idx}
                className="text-sm text-slate-700 flex items-start gap-2 leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-slate-900">Gaps</h2>
          </div>
          <ul className="space-y-2">
            {report.gaps?.map((item, idx) => (
              <li
                key={idx}
                className="text-sm text-slate-700 flex items-start gap-2 leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
