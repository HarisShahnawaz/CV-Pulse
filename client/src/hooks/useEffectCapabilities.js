import { useEffect, useRef, useState } from 'react';
import { useReducedMotion as useMotionReducedMotion } from 'motion/react';

export function useReducedMotion() {
  return Boolean(useMotionReducedMotion());
}

export function checkWebGLSupport() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function useLowPower() {
  const prefersReduced = useReducedMotion();
  const [state, setState] = useState(() => {
    if (typeof window === 'undefined') {
      return {
        isMobile: false,
        saveData: false,
        lowCores: false,
        hasWebGL: false,
      };
    }
    const isMobile = window.innerWidth < 768;
    const saveData = Boolean(navigator.connection?.saveData);
    const cores = navigator.hardwareConcurrency || 8;
    const lowCores = isMobile && cores <= 4;
    return {
      isMobile,
      saveData,
      lowCores,
      hasWebGL: checkWebGLSupport(),
    };
  });

  useEffect(() => {
    function onResize() {
      const isMobile = window.innerWidth < 768;
      const cores = navigator.hardwareConcurrency || 8;
      setState((prev) => ({
        ...prev,
        isMobile,
        lowCores: isMobile && cores <= 4,
      }));
    }
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isLowPower = prefersReduced || state.saveData || state.lowCores;

  return {
    ...state,
    prefersReduced,
    isLowPower,
    canUseWebGL: !isLowPower && state.hasWebGL && !state.isMobile,
  };
}

export function useInView({
  rootMargin = '120px',
  threshold = 0,
  once = false,
} = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      queueMicrotask(() => {
        setInView(true);
        setHasEntered(true);
      });
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting);
        setInView(visible);
        if (visible) {
          setHasEntered(true);
          if (once) observer.disconnect();
        }
      },
      { rootMargin, threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, threshold, once]);

  return { ref, inView, hasEntered };
}

export function usePageVisible() {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined'
      ? true
      : document.visibilityState === 'visible'
  );

  useEffect(() => {
    function onVisibilityChange() {
      setVisible(document.visibilityState === 'visible');
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return visible;
}
