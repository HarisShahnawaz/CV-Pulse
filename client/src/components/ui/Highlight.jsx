import { cn } from '../../lib/cn';

export function Highlight({ children, className }) {
  return (
    <span className={cn('relative inline-block px-2 mx-0.5', className)}>
      <span
        aria-hidden="true"
        className="absolute inset-0 -skew-x-10 rounded-md bg-accent/15 dark:bg-accent border border-accent/30 dark:border-accent"
      />
      <span className="relative text-accent-text dark:text-on-accent">
        {children}
      </span>
    </span>
  );
}
