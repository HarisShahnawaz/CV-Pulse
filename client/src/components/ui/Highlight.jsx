import { cn } from '../../lib/cn';

export function Highlight({ children, className }) {
  return (
    <span className={cn('relative inline-block px-2 mx-0.5', className)}>
      <span
        aria-hidden="true"
        className="absolute inset-0 -skew-x-10 rounded-md bg-accent/15 border border-accent/30"
      />
      <span className="relative text-accent-text">
        {children}
      </span>
    </span>
  );
}
