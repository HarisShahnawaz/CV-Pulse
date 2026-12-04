function getScorePalette(score) {
  if (score >= 75) {
    return {
      stroke: '#059669',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      label: 'Strong match',
    };
  }
  if (score >= 55) {
    return {
      stroke: '#2563EB',
      badge: 'bg-blue-50 text-blue-700 border-blue-200',
      label: 'Good foundation',
    };
  }
  if (score >= 35) {
    return {
      stroke: '#D97706',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      label: 'Needs work',
    };
  }
  return {
    stroke: '#E11D48',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    label: 'Early draft',
  };
}

export function ScoreRing({ score = 0, size = 164 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const palette = getScorePalette(clamped);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`CV readiness score: ${clamped} out of 100`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {clamped}
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            out of 100
          </span>
        </div>
      </div>

      <span
        className={`mt-3 inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${palette.badge}`}
      >
        {palette.label}
      </span>
    </div>
  );
}
