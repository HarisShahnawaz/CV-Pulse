import { cn } from '../../lib/cn';

const CHIP_VARIANTS = {
  neutral: 'bg-surface-2 text-muted border-border',
  accent: 'bg-accent-soft text-accent-text border-accent/30',
  success: 'bg-success/12 text-success border-success/30',
  warning: 'bg-warning/12 text-warning border-warning/30',
  danger: 'bg-danger/12 text-danger border-danger/30',
};

export function Chip({ children, variant = 'neutral', className, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap',
        CHIP_VARIANTS[variant] || CHIP_VARIANTS.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export const Badge = Chip;
