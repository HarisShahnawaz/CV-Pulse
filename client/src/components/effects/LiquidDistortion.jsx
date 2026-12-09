import { useEffect, useRef } from 'react';
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { usePageVisible } from '../../hooks/useEffectCapabilities';

const VERTEX_SHADER = `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  uniform sampler2D tMap;
  uniform vec2 uMouse;
  uniform vec2 uVelocity;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uImageRes;
  varying vec2 vUv;

  vec2 coverUv(vec2 uv, vec2 res, vec2 imgRes) {
    vec2 s = res;
    vec2 i = imgRes;
    float rs = s.x / max(s.y, 1.0);
    float ri = i.x / max(i.y, 1.0);
    vec2 newUv = uv;
    if (rs > ri) {
      float scale = ri / rs;
      newUv.y = (uv.y - 0.5) * scale + 0.5;
    } else {
      float scale = rs / ri;
      newUv.x = (uv.x - 0.5) * scale + 0.5;
    }
    return newUv;
  }

  void main() {
    vec2 uv = coverUv(vUv, uResolution, uImageRes);
    float dist = distance(vUv, uMouse);
    float ripple = exp(-dist * 5.0) * sin(dist * 24.0 - uTime * 3.5);
    vec2 offset = uVelocity * ripple * 0.035;
    // Subtle ambient drift
    offset.x += sin(uv.y * 5.0 + uTime * 0.6) * 0.002;
    offset.y += cos(uv.x * 5.0 + uTime * 0.5) * 0.002;
    gl_FragColor = texture2D(tMap, clamp(uv + offset, 0.001, 0.999));
  }
`;

export function LiquidDistortion({
  src = '/images/bg-hero.webp',
  active = true,
  onReady,
}) {
  const containerRef = useRef(null);
  const pageVisible = usePageVisible();
  const isRunning = active && pageVisible;
  const runningRef = useRef(isRunning);
  const startLoopRef = useRef(null);

  useEffect(() => {
    runningRef.current = isRunning;
    if (isRunning) {
      startLoopRef.current?.();
    }
  }, [isRunning]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    let rafId = null;
    let disposed = false;

    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        alpha: true,
        antialias: false,
      });
    } catch {
      return undefined;
    }

    const { gl } = renderer;
    gl.canvas.style.width = '100%';
    gl.canvas.style.height = '100%';
    gl.canvas.style.display = 'block';
    container.appendChild(gl.canvas);

    const texture = new Texture(gl, { generateMipmaps: false });
    const img = new Image();
    img.src = src;
    img.onload = () => {
      if (disposed) return;
      texture.image = img;
      program.uniforms.uImageRes.value = [
        img.naturalWidth || 1920,
        img.naturalHeight || 1080,
      ];
      onReady?.();
    };

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        tMap: { value: texture },
        uMouse: { value: [0.5, 0.5] },
        uVelocity: { value: [0, 0] },
        uTime: { value: 0 },
        uResolution: { value: [container.clientWidth || 1280, container.clientHeight || 720] },
        uImageRes: { value: [1920, 1080] },
      },
    });
    const mesh = new Mesh(gl, { geometry, program });

    let targetMouse = [0.5, 0.5];
    let currentMouse = [0.5, 0.5];
    let velocity = [0, 0];

    function handlePointerMove(e) {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = 1.0 - (e.clientY - rect.top) / rect.height;
      velocity[0] = Math.max(-1, Math.min(1, (nx - targetMouse[0]) * 12));
      velocity[1] = Math.max(-1, Math.min(1, (ny - targetMouse[1]) * 12));
      targetMouse = [nx, ny];
    }

    function resize() {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h);
      program.uniforms.uResolution.value = [w, h];
    }

    resize();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => resize())
        : null;
    if (ro) ro.observe(container);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let last = performance.now();
    const minDelta = 1000 / 60;

    function update(now) {
      if (disposed || !runningRef.current) {
        rafId = null;
        return;
      }
      if (now - last >= minDelta) {
        last = now;

        currentMouse[0] += (targetMouse[0] - currentMouse[0]) * 0.08;
        currentMouse[1] += (targetMouse[1] - currentMouse[1]) * 0.08;
        velocity[0] *= 0.92;
        velocity[1] *= 0.92;

        program.uniforms.uMouse.value = currentMouse;
        program.uniforms.uVelocity.value = velocity;
        program.uniforms.uTime.value = now * 0.001;

        if (texture.image) {
          renderer.render({ scene: mesh });
        }
      }
      rafId = requestAnimationFrame(update);
    }

    function startLoop() {
      if (!disposed && runningRef.current && rafId === null) {
        last = performance.now();
        rafId = requestAnimationFrame(update);
      }
    }

    startLoopRef.current = startLoop;
    startLoop();

    return () => {
      disposed = true;
      startLoopRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      gl.getExtension('WEBGL_LOST_CONTEXT')?.loseContext();
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
    };
  }, [src, onReady]);

  return <div ref={containerRef} aria-hidden="true" className="w-full h-full" />;
}

export default LiquidDistortion;
