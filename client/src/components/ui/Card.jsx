import { useRef, useState } from 'react';
import { cn } from '../../lib/cn';

export function Card({
  children,
  variant = 'solid',
  hoverable = false,
  spotlight = false,
  className,
  ...props
}) {
  const cardRef = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  function handleMouseMove(e) {
    if (!spotlight || !cardRef.current) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={
        spotlight ? () => setPos((p) => ({ ...p, active: false })) : undefined
      }
      className={cn(
        'relative rounded-2xl transition-colors overflow-hidden',
        variant === 'glass'
          ? 'cvp-glass'
          : 'bg-surface border border-border',
        hoverable && 'hover:border-teal-500/40',
        className
      )}
      {...props}
    >
      {spotlight && pos.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, rgba(45, 212, 191, 0.08), transparent 65%)`,
          }}
        />
      )}
      <div className="relative">{children}</div>
    </div>
  );
}

export function GlassCard(props) {
  return <Card variant="glass" {...props} />;
}
