import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../lib/cn';

const SKILL_CHIPS = [
  { label: 'React', pos: 'top-6 left-4 sm:left-8', delay: 0 },
  { label: 'Node.js', pos: 'top-14 right-4 sm:right-6', delay: 0.4 },
  { label: 'MongoDB', pos: 'top-1/2 -translate-y-8 left-2 sm:left-4', delay: 0.8 },
  { label: 'Express', pos: 'top-1/2 translate-y-6 right-2 sm:right-6', delay: 1.1 },
  { label: 'TypeScript', pos: 'bottom-12 left-8 sm:left-12', delay: 0.6 },
  { label: 'REST', pos: 'bottom-6 right-10 sm:right-14', delay: 1.3 },
  { label: 'Git', pos: 'top-4 left-1/2 -translate-x-1/2', delay: 0.2 },
];

export function HeroVisual({ compact = false, className }) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-3xl border border-white/15 dark:border-white/10 bg-white/65 dark:bg-white/5 sm:backdrop-blur-xl shadow-[0_8px_32px_rgba(13,148,136,0.12)]',
        compact ? 'h-48 sm:h-56' : 'h-64 sm:h-80 lg:h-105',
        className
      )}
    >
      {/* Perspective concentric rings */}
      <motion.div
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={
          prefersReduced
            ? undefined
            : { duration: 48, repeat: Infinity, ease: 'linear' }
        }
        className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80"
      >
        <div className="absolute inset-0 rounded-full border border-teal-500/20 border-dashed" />
        <div className="absolute inset-6 rounded-full border border-border" />
        <div className="absolute inset-12 rounded-full border border-teal-400/30" />
        <div className="absolute inset-20 rounded-full border border-border border-dashed" />
        <div
          className="w-24 h-24 rounded-full blur-xl"
          style={{
            background:
              'radial-gradient(circle, rgba(45,212,191,0.35) 0%, transparent 70%)',
          }}
        />
      </motion.div>

      {/* Center pulse badge */}
      <div className="absolute flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-3xl sm:text-4xl font-bold font-display text-accent-text tabular-nums">
          1–100
        </span>
        <span className="text-[11px] uppercase tracking-widest text-muted font-medium mt-0.5">
          CV Readiness
        </span>
      </div>

      {/* Floating skill chips (hidden on very small screens when compact) */}
      <div className={cn(compact ? 'hidden sm:block' : 'block')}>
        {SKILL_CHIPS.map((chip) => (
          <motion.span
            key={chip.label}
            animate={
              prefersReduced
                ? undefined
                : { y: [0, -6, 0] }
            }
            transition={
              prefersReduced
                ? undefined
                : {
                  duration: 3.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: chip.delay,
                }
            }
            className={cn(
              'absolute px-3 py-1 rounded-full text-xs font-medium bg-white/65 dark:bg-white/8 backdrop-blur-md border border-white/30 dark:border-white/15 text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_16px_rgba(13,148,136,0.12)]',
              chip.pos
            )}
          >
            {chip.label}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
