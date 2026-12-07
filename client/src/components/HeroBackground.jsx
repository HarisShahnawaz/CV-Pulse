import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

export function HeroBackground() {
  const prefersReduced = useReducedMotion();
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 45, damping: 20 });
  const y = useSpring(rawY, { stiffness: 45, damping: 20 });

  useEffect(() => {
    if (imgRef.current?.complete) {
      queueMicrotask(() => setLoaded(true));
    }
  }, []);

  useEffect(() => {
    if (prefersReduced) return undefined;
    if (
      typeof window === 'undefined' ||
      window.innerWidth < 640 ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return undefined;
    }

    function handleMouseMove(e) {
      const nx = (e.clientX / window.innerWidth - 0.5) * -24;
      const ny = (e.clientY / window.innerHeight - 0.5) * -24;
      rawX.set(nx);
      rawY.set(ny);
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [prefersReduced, rawX, rawY]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <motion.div
        initial={{ opacity: prefersReduced ? 1 : 0 }}
        animate={{ opacity: loaded || prefersReduced ? 1 : 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={prefersReduced ? undefined : { x, y, scale: 1.06 }}
        className="w-full h-full will-change-transform"
      >
        <picture>
          <source
            media="(max-width: 639px)"
            srcSet="/images/bg-hero-mobile.webp"
            width="900"
            height="1600"
          />
          <img
            ref={imgRef}
            src="/images/bg-hero.webp"
            width="1920"
            height="1080"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            onLoad={() => setLoaded(true)}
            alt=""
            className="w-full h-full object-cover object-top sm:object-center"
          />
        </picture>
      </motion.div>

      {/* Dark theme gradient & teal soft-light tint */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background:
            'linear-gradient(to right, rgba(11, 15, 16, 0.92), rgba(11, 15, 16, 0.55), rgba(11, 15, 16, 0.85))',
        }}
      />
      <div
        className="hidden dark:block absolute inset-0 bg-teal-500/15"
        style={{ mixBlendMode: 'soft-light' }}
      />

      {/* Light theme pale misty overlay (85-90%) */}
      <div
        className="dark:hidden absolute inset-0"
        style={{
          background:
            'linear-gradient(to right, rgba(244, 247, 247, 0.90), rgba(235, 244, 244, 0.82), rgba(244, 247, 247, 0.90))',
        }}
      />

      {/* Subtle grain texture */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'url(/images/bg-texture.webp)',
          backgroundRepeat: 'repeat',
        }}
      />
    </div>
  );
}
