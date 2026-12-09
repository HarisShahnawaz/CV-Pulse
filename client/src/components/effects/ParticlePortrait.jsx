import { useEffect, useRef, useState } from 'react';
import {
  useInView,
  useLowPower,
} from '../../hooks/useEffectCapabilities';
import { readThemeColors, setupCanvasLoop } from '../../lib/canvas';
import { cn } from '../../lib/cn';
import { Avatar } from '../ui';

function parseHexRgb(hex) {
  const clean = (hex || '').replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }
  return [255, 107, 26];
}

function lerpChannel(a, b, t) {
  return Math.round(a + (b - a) * t);
}

/**
 * Renders the user's avatar as an interactive particle portrait on Canvas 2D.
 * Samples pixels client-side via crossOrigin="anonymous", maps brightness to
 * the theme's accent-to-grey palette, and falls back cleanly to <Avatar> on CORS/missing image.
 */
export function ParticlePortrait({ src, name, email, className }) {
  const { isMobile, isLowPower, prefersReduced } = useLowPower();
  const { ref: containerRef, inView } = useInView({ rootMargin: '80px', once: false });
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });

  const [staticMode, setStaticMode] = useState(() => {
    try {
      return window.localStorage.getItem('cvp_static_avatar') === 'true';
    } catch {
      return false;
    }
  });
  const [samplingFailed, setSamplingFailed] = useState(false);
  const [samples, setSamples] = useState(null);

  const canAnimate = Boolean(src) && !staticMode && !prefersReduced && !isLowPower && !samplingFailed;

  // Sample pixels client-side with crossOrigin="anonymous"
  useEffect(() => {
    if (!src || staticMode || prefersReduced || isLowPower) {
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      if (cancelled) return;
      try {
        const sampleSize = isMobile ? 56 : 84;
        const off = document.createElement('canvas');
        off.width = sampleSize;
        off.height = sampleSize;
        const offCtx = off.getContext('2d', { willReadFrequently: true });
        if (!offCtx) {
          setSamplingFailed(true);
          return;
        }

        offCtx.drawImage(img, 0, 0, sampleSize, sampleSize);
        // Throws SecurityError if image server lacks CORS headers
        const data = offCtx.getImageData(0, 0, sampleSize, sampleSize).data;

        const maxParticles = isMobile ? 1200 : 4000;
        const candidates = [];
        const center = sampleSize / 2;
        const radius = sampleSize / 2;

        for (let y = 0; y < sampleSize; y++) {
          for (let x = 0; x < sampleSize; x++) {
            const dx = x - center;
            const dy = y - center;
            if (dx * dx + dy * dy > radius * radius) continue;

            const idx = (y * sampleSize + x) * 4;
            const a = data[idx + 3];
            if (a < 40) continue;

            const lum = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
            if (lum < 0.06) continue;

            candidates.push({
              nx: x / sampleSize,
              ny: y / sampleSize,
              lum,
            });
          }
        }

        if (candidates.length === 0) {
          setSamplingFailed(true);
          return;
        }

        // Subsample evenly up to maxParticles
        const stride = Math.max(1, Math.ceil(candidates.length / maxParticles));
        const picked = [];
        for (let i = 0; i < candidates.length && picked.length < maxParticles; i += stride) {
          picked.push(candidates[i]);
        }

        setSamplingFailed(false);
        setSamples(picked);
      } catch {
        setSamplingFailed(true);
      }
    };

    img.onerror = () => {
      if (!cancelled) setSamplingFailed(true);
    };

    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src, isMobile, staticMode, prefersReduced, isLowPower]);

  // Animate particles
  useEffect(() => {
    if (!canAnimate || !samples || samples.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const colors = readThemeColors();
    const accentRgb = parseHexRgb(colors.accent);
    const mutedRgb = parseHexRgb(colors.muted);
    const textRgb = parseHexRgb(colors.text);

    const particles = samples.map((s, idx) => {
      const angle = (idx * 2.399963) % (Math.PI * 2);
      const dist = 35 + ((idx * 17) % 45);
      const t = s.lum;
      // Map brightness from muted grey -> accent -> bright text
      const r =
        t < 0.55
          ? lerpChannel(mutedRgb[0], accentRgb[0], t / 0.55)
          : lerpChannel(accentRgb[0], textRgb[0], (t - 0.55) / 0.45);
      const g =
        t < 0.55
          ? lerpChannel(mutedRgb[1], accentRgb[1], t / 0.55)
          : lerpChannel(accentRgb[1], textRgb[1], (t - 0.55) / 0.45);
      const b =
        t < 0.55
          ? lerpChannel(mutedRgb[2], accentRgb[2], t / 0.55)
          : lerpChannel(accentRgb[2], textRgb[2], (t - 0.55) / 0.45);

      return {
        nx: s.nx,
        ny: s.ny,
        ox: 0,
        oy: 0,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        phase: (idx % 60) * 0.1,
        size: isMobile ? 1.5 : 1.35,
        color: `rgb(${r} ${g} ${b})`,
      };
    });

    const cleanup = setupCanvasLoop({
      canvas,
      fps: 60,
      active: inView,
      onResize: ({ width, height }) => {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.ox = p.nx * width;
          p.oy = p.ny * height;
          if (p.x === 0 && p.y === 0) {
            p.x = width * 0.5 + (Math.random() - 0.5) * width;
            p.y = height * 0.5 + (Math.random() - 0.5) * height;
          }
        }
      },
      onFrame: ({ ctx, width, height, now }) => {
        ctx.clearRect(0, 0, width, height);
        const pointer = pointerRef.current;
        const timeSec = now * 0.0015;
        const scatterRadius = 32;

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.ox === 0 && p.oy === 0) {
            p.ox = p.nx * width;
            p.oy = p.ny * height;
            p.x = width * 0.5 + p.x;
            p.y = height * 0.5 + p.y;
          }

          const driftX = Math.sin(timeSec + p.phase) * 0.8;
          const driftY = Math.cos(timeSec * 0.9 + p.phase) * 0.8;
          const targetX = p.ox + driftX;
          const targetY = p.oy + driftY;

          // Spring back toward origin
          p.vx += (targetX - p.x) * 0.08;
          p.vy += (targetY - p.y) * 0.08;

          // Cursor scatter
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < scatterRadius * scatterRadius && distSq > 0.1) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / scatterRadius) * 4.5;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;

          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        }
      },
    });

    return cleanup;
  }, [canAnimate, samples, inView, isMobile]);

  function handlePointerMove(e) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  }

  function handlePointerLeave() {
    pointerRef.current.active = false;
  }

  function toggleStatic() {
    setStaticMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('cvp_static_avatar', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  const showCanvas = canAnimate && samples && samples.length > 0;

  return (
    <div ref={containerRef} className={cn('flex items-center gap-3', className)}>
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border border-border bg-surface-2 shrink-0 flex items-center justify-center">
        {showCanvas ? (
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            aria-label={`${name || 'User'} particle portrait`}
            className="w-full h-full block cursor-crosshair"
          />
        ) : (
          <Avatar
            src={src}
            name={name}
            email={email}
            className="w-full h-full text-base border-0"
          />
        )}
      </div>

      {src && !prefersReduced && !isLowPower && !samplingFailed && (
        <button
          type="button"
          onClick={toggleStatic}
          aria-pressed={staticMode}
          className="text-[11px] font-medium text-muted hover:text-text underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded px-1 py-0.5"
        >
          {staticMode ? 'Particle avatar' : 'Static avatar'}
        </button>
      )}
    </div>
  );
}
