import { cn } from '../../lib/cn';

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-border bg-surface/50',
        className
      )}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-teal-500/12 border border-teal-500/25 text-accent-text flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      )}
      <h2 className="text-base font-semibold text-text mb-1.5">{title}</h2>
      {description && (
        <p className="text-sm text-muted max-w-md mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
