import { useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { motion } from 'motion/react';
import { useInView, useLowPower } from '../../hooks/useEffectCapabilities';
import { Card, Chip } from '../ui';

export function BeforeAfterSlider() {
  const [position, setPosition] = useState(50);
  const [nudged, setNudged] = useState(false);
  const trackRef = useRef(null);
  const draggingRef = useRef(false);
  const { isLowPower } = useLowPower();
  const { ref: sectionRef, inView } = useInView({ once: true, rootMargin: '0px' });

  useEffect(() => {
    if (!inView || isLowPower || nudged) return undefined;
    const t1 = setTimeout(() => {
      setNudged(true);
      setPosition(64);
    }, 350);
    const t2 = setTimeout(() => setPosition(50), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [inView, isLowPower, nudged]);

  function updateFromClientX(clientX) {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(5, Math.min(95, Math.round(pct))));
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((p) => Math.max(5, p - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((p) => Math.min(95, p + 5));
    }
  }

  const afterRatio = (100 - position) / 100;
  const interpolatedScore = Math.round(54 + afterRatio * (86 - 54));

  return (
    <section id="comparison" ref={sectionRef} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Chip variant="accent" className="mb-2">
            Sample CV Comparison
          </Chip>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-text">
            Fix your CV, watch the score move
          </h2>
          <p className="text-sm text-muted mt-1">
            Drag the handle (or use Left/Right arrows) to compare a Sample CV
            before and after applying CV-Pulse fixes.
          </p>
        </div>

        <Card className="px-4 py-2.5 flex items-center gap-3 self-start">
          <span className="text-xs text-muted">Sample Score</span>
          <span className="text-2xl font-bold font-display text-accent-text tabular-nums">
            {interpolatedScore}
          </span>
          <Chip variant={interpolatedScore >= 75 ? 'accent' : 'warning'}>
            {interpolatedScore >= 75 ? 'Strong match' : 'Needs work'}
          </Chip>
        </Card>
      </div>

      <div
        ref={trackRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        className="relative rounded-2xl border border-border bg-surface overflow-hidden select-none touch-pan-y cursor-ew-resize"
      >
        {/* AFTER layer (full width underneath) */}
        <div className="p-6 sm:p-8 space-y-5 bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <p className="text-base font-bold text-text">
                Zainab Tariq — Sample CV (After)
              </p>
              <p className="text-xs text-muted">
                BS Computer Science • CGPA 3.55/4.0 • Lahore
              </p>
            </div>
            <Chip variant="accent">After Fixes • 86/100</Chip>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-accent-text">
                Target Skills Matched
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['React', 'Node.js', 'Express', 'MongoDB', 'TypeScript', 'Git'].map(
                  (s) => (
                    <Chip key={s} variant="accent">
                      {s}
                    </Chip>
                  )
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold uppercase tracking-wider text-accent-text">
                Projects &amp; Measurable Impact
              </p>
              <p className="text-text leading-relaxed">
                <strong>PulseCart (FYP):</strong> Built MERN e-commerce API
                handling 500+ test orders, JWT auth, and live Vercel demo +
                GitHub repo.
              </p>
            </div>
          </div>
        </div>

        {/* BEFORE layer (clipped cleanly with clip-path to match container width) */}
        <div
          aria-hidden="true"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          className="absolute inset-0 bg-surface-2 pointer-events-none"
        >
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div>
                <p className="text-base font-bold text-text">
                  Zainab Tariq — Sample CV (Before)
                </p>
                <p className="text-xs text-muted">
                  BS Computer Science • Marks not listed
                </p>
              </div>
              <Chip variant="warning">Before • 54/100</Chip>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="space-y-2">
                <p className="font-semibold uppercase tracking-wider text-muted">
                  Skills Listed
                </p>
                <p className="text-muted">
                  MS Word, HTML, CSS, C++, Teamwork, Hardworking
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-semibold uppercase tracking-wider text-muted">
                  Projects (No links or metrics)
                </p>
                <p className="text-muted leading-relaxed">
                  Made a shopping website for university project using
                  JavaScript.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Draggable handle */}
        <motion.div
          role="slider"
          tabIndex={0}
          aria-label="Compare Sample CV before and after fixes"
          aria-valuemin={5}
          aria-valuemax={95}
          aria-valuenow={position}
          onKeyDown={handleKeyDown}
          style={{ left: `${position}%` }}
          className="absolute inset-y-0 -translate-x-1/2 flex items-center justify-center focus:outline-none group"
        >
          <div className="w-0.5 h-full bg-accent" />
          <div className="absolute min-w-11 min-h-11 rounded-full bg-accent text-on-accent flex items-center justify-center shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-accent group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-bg">
            <GripVertical className="w-4 h-4" aria-hidden="true" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default BeforeAfterSlider;
