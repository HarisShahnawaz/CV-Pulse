export function BackgroundDepth() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden app-grid-bg"
    >
      <div
        className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full blur-[120px]"
        style={{
          background: 'radial-gradient(circle, #14B8A6 0%, transparent 70%)',
          opacity: 'var(--glow-opacity)',
        }}
      />
      <div
        className="absolute -bottom-48 -right-40 w-[540px] h-[540px] rounded-full blur-[130px]"
        style={{
          background: 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)',
          opacity: 'var(--glow-opacity)',
        }}
      />
    </div>
  );
}
