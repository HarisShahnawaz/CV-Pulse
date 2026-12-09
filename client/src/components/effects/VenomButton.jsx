import { useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useLowPower } from '../../hooks/useEffectCapabilities';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';

const BLOBS = [
  { cx: '18%', cy: '50%', dx: -14, dy: -16, r: 16, delay: 0 },
  { cx: '45%', cy: '25%', dx: 6, dy: -18, r: 14, delay: 0.04 },
  { cx: '75%', cy: '65%', dx: 16, dy: 14, r: 15, delay: 0.08 },
  { cx: '88%', cy: '35%', dx: 14, dy: -12, r: 12, delay: 0.05 },
];

export function VenomButton({
  as: AsComponent,
  children,
  size = 'lg',
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className,
  type = 'button',
  ...props
}) {
  const { isLowPower } = useLowPower();
  const filterId = useId().replace(/:/g, '');
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  if (isLowPower) {
    return (
      <Button
        as={AsComponent}
        variant="primary"
        size={size}
        loading={loading}
        disabled={disabled}
        leftIcon={LeftIcon}
        rightIcon={RightIcon}
        className={className}
        type={type}
        {...props}
      >
        {children}
      </Button>
    );
  }

  const isDisabled = disabled || loading;
  const sizeClass =
    size === 'sm'
      ? 'min-h-[44px] sm:min-h-[36px] px-4 text-xs'
      : size === 'md'
        ? 'min-h-[44px] sm:min-h-[42px] px-5 text-sm'
        : 'min-h-[48px] px-7 text-sm';

  const Tag = AsComponent || motion.button;
  const motionProps = AsComponent
    ? {}
    : {
        type,
        disabled: isDisabled,
        whileTap: isDisabled ? undefined : { scale: 0.97 },
      };

  return (
    <Tag
      onMouseEnter={() => !isDisabled && setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onPointerDown={() => !isDisabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      className={cn(
        'relative inline-flex items-center justify-center rounded-xl font-semibold text-on-accent select-none cursor-pointer overflow-visible',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
        'disabled:opacity-50 disabled:cursor-not-allowed cvp-primary-glow',
        sizeClass,
        className
      )}
      {...motionProps}
      {...props}
    >
      {/* Hidden SVG goo filter definition */}
      <svg className="sr-only" aria-hidden="true" width="0" height="0">
        <defs>
          <filter id={`venom-${filterId}`}>
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="6"
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* Background goo layer only — label stays sharp above */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{ filter: `url(#venom-${filterId})` }}
      >
        <motion.span
          animate={{
            scaleX: pressed ? 1.04 : hovered ? 1.02 : 1,
            scaleY: pressed ? 0.94 : 1,
          }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className="absolute inset-0 rounded-xl bg-gradient-to-b from-accent-hover to-accent"
        />
        {BLOBS.map((blob, i) => (
          <motion.span
            key={i}
            animate={
              hovered
                ? { x: blob.dx, y: blob.dy, scale: pressed ? 1.25 : 1.05, opacity: 1 }
                : { x: 0, y: 0, scale: 0.4, opacity: 0 }
            }
            transition={{
              type: 'spring',
              stiffness: 320,
              damping: 18,
              delay: hovered ? blob.delay : 0,
            }}
            style={{
              left: blob.cx,
              top: blob.cy,
              width: blob.r * 2,
              height: blob.r * 2,
              marginLeft: -blob.r,
              marginTop: -blob.r,
            }}
            className="absolute rounded-full bg-accent"
          />
        ))}
      </span>

      {/* Sharp foreground content */}
      <span className="relative z-10 inline-flex items-center gap-2">
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          LeftIcon && <LeftIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{children}</span>
        {!loading && RightIcon && (
          <RightIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
      </span>
    </Tag>
  );
}
