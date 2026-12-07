import { AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';
import { motion } from 'motion/react';
import { Card, Chip } from './ui';

const PRIORITY_VARIANT = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

function barColor(ratio) {
  if (ratio >= 0.75) return 'bg-teal-400';
  if (ratio >= 0.5) return 'bg-warning';
  return 'bg-danger';
}

const listVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22 } },
};

export function ScoreBreakdown({ report }) {
  if (!report) return null;

  const sortedFixes = [...(report.fixes || [])].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return (order[a.priority] ?? 1) - (order[b.priority] ?? 1);
  });

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <h2 className="text-base font-semibold text-text mb-4">
          Category Breakdown
        </h2>
        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="show"
          className="space-y-4"
        >
          {report.breakdown?.map((item) => {
            const ratio = item.max > 0 ? item.score / item.max : 0;
            const pct = Math.min(100, Math.round(ratio * 100));
            return (
              <motion.div key={item.category} variants={itemVariants}>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span className="text-sm font-medium text-text">
                    {item.category}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-muted">
                    {item.score} / {item.max}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor(
                      ratio
                    )}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {item.notes && (
                  <p className="text-xs text-muted mt-1.5 leading-relaxed">
                    {item.notes}
                  </p>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </Card>

      {sortedFixes.length > 0 && (
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Wrench className="w-4 h-4 text-accent-text" aria-hidden="true" />
            <h2 className="text-base font-semibold text-text">
              Prioritized Fixes
            </h2>
          </div>
          <motion.ul
            variants={listVariants}
            initial="hidden"
            animate="show"
            className="space-y-2.5"
          >
            {sortedFixes.map((fix, idx) => (
              <motion.li
                key={idx}
                variants={itemVariants}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-2/70 border border-border"
              >
                <Chip
                  variant={PRIORITY_VARIANT[fix.priority] || 'warning'}
                  className="uppercase tracking-wide text-[11px] shrink-0 mt-0.5"
                >
                  {fix.priority}
                </Chip>
                <span className="text-sm text-text leading-relaxed">
                  {fix.text}
                </span>
              </motion.li>
            ))}
          </motion.ul>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
            <h2 className="text-base font-semibold text-text">Strengths</h2>
          </div>
          <ul className="space-y-2">
            {report.strengths?.map((item, idx) => (
              <li
                key={idx}
                className="text-sm text-muted flex items-start gap-2 leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-success mt-2 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-warning" aria-hidden="true" />
            <h2 className="text-base font-semibold text-text">Gaps</h2>
          </div>
          <ul className="space-y-2">
            {report.gaps?.map((item, idx) => (
              <li
                key={idx}
                className="text-sm text-muted flex items-start gap-2 leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-warning mt-2 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
