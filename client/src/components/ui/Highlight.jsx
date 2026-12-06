import { cn } from '../../lib/cn';

export function Highlight({ children, className }) {
  return (
    <span className={cn('relative inline-block px-1.5 mx-0.5', className)}>
      <span
        aria-hidden="true"
        className="absolute inset-0 -skew-x-10 rounded-md bg-teal-500/25 dark:bg-teal-400/22 border border-teal-500/40"
      />
      <span className="relative text-accent-text">{children}</span>
    </span>
  );
}
