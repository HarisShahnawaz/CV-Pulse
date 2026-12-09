import { useEffect, useRef, useState } from 'react';
import { useLowPower } from '../../hooks/useEffectCapabilities';
import { readThemeColors, setupCanvasLoop } from '../../lib/canvas';
import { cn } from '../../lib/cn';

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Ordered-dither (Bayer 4x4) Canvas 2D burst/implosion overlay.
 * Non-blocking (pointer-events-none) and <= 900ms.
 */
export function DitherBurst({
  active = false,
  mode = 'explode',
  duration = 820,
  onComplete,
  className,
}) {
  const { prefersReduced, isLowPower } = useLowPower();
  const canvasRef = useRef(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active) {
      queueMicrotask(() => setDone(false));
      return;
    }
    if (prefersReduced || isLowPower) {
      queueMicrotask(() => setDone(true));
      onComplete?.();
    }
  }, [active, prefersReduced, isLowPower, onComplete]);

  useEffect(() => {
    if (!active || prefersReduced || isLowPower || done) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const colors = readThemeColors();
    const clampedDuration = Math.min(900, Math.max(300, duration));
    let particles = [];
    let startTime = null;

    function buildParticles(width, height) {
      if (width <= 0 || height <= 0) return;
      const step = Math.max(6, Math.ceil(Math.sqrt((width * height) / 900)));
      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const cx = width / 2;
      const cy = height / 2;
      const maxDist = Math.hypot(cx, cy) || 1;
      const list = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * step + step * 0.5;
          const y = r * step + step * 0.5;
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.hypot(dx, dy);
          const normDist = dist / maxDist;
          const threshold = BAYER_4X4[r % 4][c % 4] / 16;

          // Keep particles matching Bayer dither pattern weighted by radial falloff
          const radialBias = mode === 'implode' ? 1 - normDist * 0.55 : 0.85 - normDist * 0.35;
          if (threshold > radialBias) continue;

          const angle = Math.atan2(dy, dx) + ((r * 7 + c * 13) % 11 - 5) * 0.08;
          const speed = 40 + ((r * 31 + c * 17) % 100) * 1.1;
          const isAccent = (r + c) % 3 !== 0;

          list.push({
            ox: x,
            oy: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.max(2, step * 0.68),
            color: isAccent ? colors.accent : colors.text,
            baseAlpha: isAccent ? 0.9 : 0.45,
          });
        }
      }
      particles = list;
    }

    const cleanup = setupCanvasLoop({
      canvas,
      fps: 60,
      active: true,
      onResize: ({ width, height }) => {
        buildParticles(width, height);
      },
      onFrame: ({ ctx, width, height, now }) => {
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;
        const rawT = Math.min(1, elapsed / clampedDuration);
        const eased = easeOutCubic(rawT);

        ctx.clearRect(0, 0, width, height);

        if (particles.length === 0) {
          buildParticles(width, height);
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          let x;
          let y;
          let alpha;

          if (mode === 'implode') {
            const inv = 1 - eased;
            x = p.ox + p.vx * inv * 1.4;
            y = p.oy + p.vy * inv * 1.4;
            const fadeOut = rawT > 0.65 ? 1 - (rawT - 0.65) / 0.35 : 1;
            alpha = p.baseAlpha * fadeOut;
          } else {
            x = p.ox + p.vx * eased * 1.6;
            y = p.oy + p.vy * eased * 1.6 + eased * eased * 24;
            alpha = p.baseAlpha * (1 - eased);
          }

          if (alpha <= 0.01) continue;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(x - p.size * 0.5, y - p.size * 0.5, p.size, p.size);
        }
        ctx.globalAlpha = 1;

        if (rawT >= 1) {
          setDone(true);
          onComplete?.();
        }
      },
    });

    return cleanup;
  }, [active, mode, duration, prefersReduced, isLowPower, done, onComplete]);

  if (!active || prefersReduced || isLowPower || done) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 w-full h-full z-20',
        className
      )}
    />
  );
}
