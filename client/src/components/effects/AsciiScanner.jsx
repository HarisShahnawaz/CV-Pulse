import { useEffect, useRef } from 'react';
import {
  useInView,
  useLowPower,
  usePageVisible,
} from '../../hooks/useEffectCapabilities';
import { readThemeColors, setupCanvasLoop } from '../../lib/canvas';
import { cn } from '../../lib/cn';

const NOISE_CHARS = '.:-=+*#%';
const DOC_LINES = [
  'CANDIDATE PROFILE   // VERIFIED',
  'EDUCATION           // BS COMPUTER SCIENCE',
  'SKILLS MATCH        // REACT NODE MONGODB GIT',
  'PROJECTS            // FULL-STACK WEB APP',
  'EXPERIENCE          // INTERNSHIP + FYP',
  'ATS STRUCTURE       // CLEAR SECTIONS',
  'LINKS               // GITHUB + LINKEDIN',
];

function drawAsciiFrame({ ctx, width, height, scanRow, colors }) {
  ctx.clearRect(0, 0, width, height);
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';

  const charW = 8;
  const lineH = 16;
  const cols = Math.max(12, Math.floor(width / charW));
  const rows = Math.max(4, Math.floor(height / lineH));

  for (let r = 0; r < rows; r += 1) {
    const y = r * lineH;
    const isScan = Math.abs(r - scanRow) <= 1;
    const resolved = r < scanRow;
    const template = DOC_LINES[r % DOC_LINES.length];

    if (isScan) {
      ctx.fillStyle = colors.accentSoft;
      ctx.fillRect(0, y, width, lineH);
    }

    let line = '';
    for (let c = 0; c < cols; c += 1) {
      if (resolved && c < template.length) {
        line += template[c];
      } else {
        const seed = (r * 31 + c * 17 + Math.floor(scanRow * 3)) % NOISE_CHARS.length;
        line += NOISE_CHARS[Math.abs(seed)];
      }
    }

    ctx.fillStyle = isScan
      ? colors.accent
      : resolved
        ? colors.text
        : colors.muted;
    ctx.globalAlpha = isScan ? 0.95 : resolved ? 0.72 : 0.35;
    ctx.fillText(line, 4, y + 2);
  }
  ctx.globalAlpha = 1;
}

export function AsciiScanner({
  label = 'Reading your CV…',
  variant = 'card', // 'card' | 'strip'
  className,
}) {
  const canvasRef = useRef(null);
  const { isLowPower } = useLowPower();
  const { ref: viewRef, inView } = useInView({ rootMargin: '80px' });
  const pageVisible = usePageVisible();

  const shouldAnimate = !isLowPower && inView && pageVisible;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let scanRow = 3;
    const colors = readThemeColors();

    if (!shouldAnimate) {
      // Static single frame for reduced motion / off-screen
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawAsciiFrame({ ctx, width: w, height: h, scanRow: 3, colors });
      }
      return undefined;
    }

    return setupCanvasLoop({
      canvas,
      fps: 13,
      active: shouldAnimate,
      onFrame: ({ ctx, width, height }) => {
        const rows = Math.max(4, Math.floor(height / 16));
        scanRow = (scanRow + 0.35) % (rows + 2);
        drawAsciiFrame({
          ctx,
          width,
          height,
          scanRow,
          colors: readThemeColors(),
        });
      },
    });
  }, [shouldAnimate]);

  if (variant === 'strip') {
    return (
      <div
        ref={viewRef}
        aria-hidden="true"
        className={cn(
          'pointer-events-none overflow-hidden rounded-xl border border-border/50 bg-surface/30 opacity-45',
          className
        )}
      >
        <canvas ref={canvasRef} className="w-full h-16 block" />
      </div>
    );
  }

  return (
    <div
      ref={viewRef}
      aria-live="polite"
      className={cn(
        'rounded-2xl border border-border bg-surface/80 p-4 space-y-2.5',
        className
      )}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-accent-text animate-pulse">
          {label}
        </span>
        <span className="font-mono text-[11px] text-muted">AI SCAN</span>
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="w-full h-28 block rounded-lg bg-bg/60"
      />
    </div>
  );
}
