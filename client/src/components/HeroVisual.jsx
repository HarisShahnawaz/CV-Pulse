import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { useLowPower } from '../hooks/useEffectCapabilities';
import { cn } from '../lib/cn';

const SKILL_CHIPS = [
  { label: 'React', pos: 'top-6 left-4 sm:left-8', delay: 0, depth: 14 },
  { label: 'Node.js', pos: 'top-14 right-4 sm:right-6', delay: 0.4, depth: 18 },
  { label: 'MongoDB', pos: 'top-1/2 -translate-y-8 left-2 sm:left-4', delay: 0.8, depth: 12 },
  { label: 'Express', pos: 'top-1/2 translate-y-6 right-2 sm:right-6', delay: 1.1, depth: 16 },
  { label: 'TypeScript', pos: 'bottom-12 left-8 sm:left-12', delay: 0.6, depth: 15 },
  { label: 'REST', pos: 'bottom-6 right-10 sm:right-14', delay: 1.3, depth: 11 },
  { label: 'Git', pos: 'top-4 left-1/2 -translate-x-1/2', delay: 0.2, depth: 13 },
];

export function HeroVisual({ compact = false, className }) {
  const { isLowPower, isMobile } = useLowPower();
  const cardRef = useRef(null);
  const [specPos, setSpecPos] = useState({ x: 50, y: 50, active: false });

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawChipX = useMotionValue(0);
  const rawChipY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, { stiffness: 140, damping: 20 });
  const rotateY = useSpring(rawRotateY, { stiffness: 140, damping: 20 });
  const chipX = useSpring(rawChipX, { stiffness: 100, damping: 20 });
  const chipY = useSpring(rawChipY, { stiffness: 100, damping: 20 });

  const enableTilt = !isLowPower && !isMobile;

  useEffect(() => {
    if (!enableTilt) return undefined;
    if (window.matchMedia('(pointer: coarse)').matches) return undefined;

    function handleMove(e) {
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      const clampedX = Math.max(-0.6, Math.min(0.6, nx));
      const clampedY = Math.max(-0.6, Math.min(0.6, ny));

      rawRotateY.set(clampedX * 12); // max ~7.2 deg
      rawRotateX.set(-clampedY * 12);
      rawChipX.set(clampedX * 18);
      rawChipY.set(clampedY * 18);
      setSpecPos({
        x: Math.max(0, Math.min(100, (nx + 0.5) * 100)),
        y: Math.max(0, Math.min(100, (ny + 0.5) * 100)),
        active: true,
      });
    }

    function handleLeave() {
      rawRotateX.set(0);
      rawRotateY.set(0);
      rawChipX.set(0);
      rawChipY.set(0);
      setSpecPos((p) => ({ ...p, active: false }));
    }

    const el = cardRef.current;
    el?.addEventListener('pointermove', handleMove, { passive: true });
    el?.addEventListener('pointerleave', handleLeave);
    return () => {
      el?.removeEventListener('pointermove', handleMove);
      el?.removeEventListener('pointerleave', handleLeave);
    };
  }, [enableTilt, rawRotateX, rawRotateY, rawChipX, rawChipY]);

  return (
    <div
      ref={cardRef}
      aria-hidden="true"
      style={{ perspective: 900 }}
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-3xl cvp-glass',
        compact ? 'h-48 sm:h-56' : 'h-64 sm:h-80 lg:h-105',
        className
      )}
    >
      {/* Specular highlight */}
      {enableTilt && specPos.active && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(280px circle at ${specPos.x}% ${specPos.y}%, rgba(255, 255, 255, 0.12), transparent 65%)`,
          }}
        />
      )}

      {/* Layer 1: Concentric rings */}
      <motion.div
        animate={isLowPower ? undefined : { rotate: 360 }}
        transition={
          isLowPower
            ? undefined
            : { duration: 48, repeat: Infinity, ease: 'linear' }
        }
        className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80"
      >
        <div className="absolute inset-0 rounded-full border border-accent/25 border-dashed" />
        <div className="absolute inset-6 rounded-full border border-border" />
        <div className="absolute inset-12 rounded-full border border-accent/35" />
        <div className="absolute inset-20 rounded-full border border-border border-dashed" />
        <div
          className="w-24 h-24 rounded-full blur-xl opacity-45"
          style={{
            background:
              'radial-gradient(circle, var(--accent) 0%, transparent 70%)',
          }}
        />
      </motion.div>

      {/* Layer 2: 3D tilted Glass CV Card */}
      <motion.div
        style={enableTilt ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        className="absolute w-52 sm:w-60 rounded-2xl border border-white/20 bg-surface/80 backdrop-blur-md p-4 shadow-2xl pointer-events-none"
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent-soft text-accent-text border border-accent/30">
            Sample CV
          </span>
          <span className="text-lg font-bold font-display text-accent-text tabular-nums">
            86/100
          </span>
        </div>
        <p className="text-xs font-semibold text-text truncate">
          MERN Stack Developer
        </p>
        <p className="text-[11px] text-muted mt-0.5">
          Skills + Projects + ATS Verified
        </p>
        <div className="mt-3 space-y-1.5">
          <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
            <div className="h-full w-4/5 rounded-full bg-accent" />
          </div>
          <div className="h-1.5 w-3/4 rounded-full bg-surface-2 overflow-hidden">
            <div className="h-full w-3/4 rounded-full bg-accent/70" />
          </div>
        </div>
      </motion.div>

      {/* Layer 3: Floating skill chips */}
      <motion.div
        style={enableTilt ? { x: chipX, y: chipY } : undefined}
        className={cn('absolute inset-0 pointer-events-none', compact ? 'hidden sm:block' : 'block')}
      >
        {SKILL_CHIPS.map((chip) => (
          <motion.span
            key={chip.label}
            animate={isLowPower ? undefined : { y: [0, -6, 0] }}
            transition={
              isLowPower
                ? undefined
                : {
                    duration: 3.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: chip.delay,
                  }
            }
            className={cn(
              'absolute px-3 py-1 rounded-full text-xs font-medium bg-white/75 dark:bg-white/8 backdrop-blur-md border border-border dark:border-white/15 text-text shadow-sm',
              chip.pos
            )}
          >
            {chip.label}
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
}
