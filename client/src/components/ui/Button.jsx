import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../../lib/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-gradient-to-b from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-600 text-[#042321] dark:text-[#041B19] font-semibold shadow-[0_0_0_1px_rgba(20,184,166,0.25),0_8px_24px_rgba(20,184,166,0.18)] border border-teal-400/30',
  secondary:
    'bg-surface hover:bg-surface-2 text-text border border-border font-medium',
  ghost:
    'bg-transparent hover:bg-surface-2 text-muted hover:text-text border border-transparent font-medium',
  danger:
    'bg-danger/15 hover:bg-danger/25 text-danger border border-danger/30 font-medium',
};

const SIZE_CLASSES = {
  sm: 'min-h-[44px] sm:min-h-[34px] px-3.5 text-xs gap-1.5',
  md: 'min-h-[44px] sm:min-h-[40px] px-4.5 text-sm gap-2',
  lg: 'min-h-[48px] px-6 text-sm gap-2',
};

export function buttonClasses({ variant = 'primary', size = 'md', className } = {}) {
  return cn(
    'inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer select-none',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className
  );
}

export function Button({
  as: AsComponent,
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className,
  type = 'button',
  ...props
}) {
  const isDisabled = disabled || loading;
  const classes = buttonClasses({ variant, size, className });

  const content = (
    <>
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        LeftIcon && <LeftIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      <span>{children}</span>
      {!loading && RightIcon && (
        <RightIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
    </>
  );

  if (AsComponent) {
    return (
      <AsComponent className={classes} {...props}>
        {content}
      </AsComponent>
    );
  }

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { y: -1 }}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className={classes}
      {...props}
    >
      {content}
    </motion.button>
  );
}
