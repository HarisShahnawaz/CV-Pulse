import { cn } from '../../lib/cn';

export function Skeleton({ className }) {
  return <div className={cn('cvp-skeleton rounded-xl', className)} aria-hidden="true" />;
}

export function SkeletonRow() {
  return (
    <div className="flex items-center justify-between gap-4 p-4 border-b border-border last:border-b-0">
      <div className="space-y-2 flex-1">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3 w-72 max-w-full" />
      </div>
      <Skeleton className="h-8 w-20 rounded-xl" />
    </div>
  );
}
