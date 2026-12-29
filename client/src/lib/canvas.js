export function readThemeColors() {
  if (typeof window === 'undefined') {
    return {
      bg: '#FAF7F4',
      surface: '#FFFFFF',
      surface2: '#F3EEE9',
      border: '#E6DDD5',
      text: '#16130F',
      muted: '#6B645C',
      accent: '#E8590C',
      accentHover: '#C2410C',
      accentSoft: 'rgba(232, 89, 12, 0.12)',
    };
  }
  const styles = getComputedStyle(document.documentElement);
  const get = (name, fallback) =>
    styles.getPropertyValue(name).trim() || fallback;

  return {
    bg: get('--bg', '#0A0A0B'),
    surface: get('--surface', '#131315'),
    surface2: get('--surface-2', '#1B1B1E'),
    border: get('--border', '#2A2A2E'),
    text: get('--text', '#F5F3F0'),
    muted: get('--muted', '#9A958E'),
    accent: get('--accent', '#FF6B1A'),
    accentHover: get('--accent-hover', '#FF8340'),
    accentSoft: get('--accent-soft', 'rgba(255, 107, 26, 0.12)'),
  };
}


export function setupCanvasLoop({
  canvas,
  onFrame,
  onResize,
  fps = 60,
  active = true,
}) {
  if (!canvas) return () => { };
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => { };

  let rafId = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastTime = 0;
  const frameInterval = 1000 / Math.max(1, fps);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    onResize?.({ ctx, width, height, dpr });
  }

  function loop(now) {
    if (!active || document.hidden) {
      rafId = null;
      return;
    }

    if (now - lastTime >= frameInterval) {
      lastTime = now;
      onFrame({ ctx, width, height, dpr, now });
    }
    rafId = requestAnimationFrame(loop);
  }

  function startIfAllowed() {
    if (active && !document.hidden && rafId === null) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      stop();
    } else {
      startIfAllowed();
    }
  }

  resize();

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => resize())
      : null;
  if (ro) ro.observe(canvas);

  document.addEventListener('visibilitychange', onVisibilityChange);
  startIfAllowed();

  return () => {
    stop();
    if (ro) ro.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
