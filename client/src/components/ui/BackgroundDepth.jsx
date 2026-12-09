export function BackgroundDepth() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-20 overflow-hidden app-grid-bg"
    >
      {/* Subtle misty scenery behind app pages (blur on sm+ only for mobile perf) */}
      <picture className="absolute inset-0">
        <source
          media="(max-width: 639px)"
          srcSet="/images/bg-hero-mobile.webp"
          width="900"
          height="1600"
        />
        <img
          src="/images/bg-hero.webp"
          width="1920"
          height="1080"
          loading="lazy"
          decoding="async"
          alt=""
          className="w-full h-full object-cover object-top sm:object-center opacity-[0.08] sm:blur-[40px] scale-105"
        />
      </picture>

      {/* Light-theme pale warm wash so app pages stay crisp */}
      <div className="dark:hidden absolute inset-0 bg-bg/85" />

      {/* Subtle grain */}
      <div
        className="hidden sm:block absolute inset-0 opacity-15"
        style={{
          backgroundImage: 'url(/images/bg-texture.webp)',
          backgroundRepeat: 'repeat',
        }}
      />

      <div
        className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full blur-[120px]"
        style={{
          background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)',
          opacity: 'var(--glow-opacity)',
        }}
      />
      <div
        className="absolute -bottom-48 -right-40 w-[540px] h-[540px] rounded-full blur-[130px]"
        style={{
          background: 'radial-gradient(circle, var(--muted) 0%, transparent 70%)',
          opacity: 'var(--glow-opacity)',
        }}
      />
    </div>
  );
}
