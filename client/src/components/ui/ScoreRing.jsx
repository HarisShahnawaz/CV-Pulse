import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useUiStore } from '../../store/uiStore';
import { Chip } from './Chip';

function readCssVar(name, fallback) {
  if (typeof window === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return val || fallback;
}

function getScoreMeta(score) {
  if (score >= 75) {
    return {
      stroke: readCssVar('--accent', '#FF6B1A'),
      variant: 'accent',
      label: 'Strong match',
    };
  }
  if (score >= 50) {
    return {
      stroke: readCssVar('--warning', '#FBBF24'),
      variant: 'warning',
      label: 'Good foundation',
    };
  }
  return {
    stroke: readCssVar('--danger', '#F43F5E'),
    variant: 'danger',
    label: 'Needs work',
  };
}

export function ScoreRing({ score = 0, size = 168 }) {
  const target = Math.max(0, Math.min(100, Math.round(score)));
  const prefersReduced = useReducedMotion();
  const darkMode = useUiStore((s) => s.darkMode);
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    if (prefersReduced) return undefined;

    let frame;
    const duration = 1200;
    const start = performance.now();

    function step(now) {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setAnimatedScore(Math.round(eased * target));
      if (elapsed < 1) {
        frame = requestAnimationFrame(step);
      }
    }

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, prefersReduced]);

  const displayScore = prefersReduced ? target : animatedScore;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayScore / 100) * circumference;
  // Re-read CSS var when darkMode toggles so SVG stroke stays synced
  const meta = getScoreMeta(target, darkMode);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <motion.div
          aria-hidden="true"
          animate={
            prefersReduced
              ? { opacity: 0.22 }
              : { opacity: [0.16, 0.36, 0.16] }
          }
          transition={
            prefersReduced
              ? undefined
              : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
          }
          className="pointer-events-none absolute -inset-4 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, var(--accent) 0%, transparent 70%)',
          }}
        />
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`CV readiness score: ${target} out of 100`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={meta.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              filter:
                target >= 75
                  ? `drop-shadow(0 0 8px ${readCssVar('--accent-soft', 'rgba(255,107,26,0.3)')})`
                  : undefined,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold font-display tracking-tight text-text tabular-nums">
            {displayScore}
          </span>
          <span className="text-xs font-medium text-muted">out of 100</span>
        </div>
      </div>

      <Chip variant={meta.variant} className="mt-3">
        {meta.label}
      </Chip>
    </div>
  );
}
