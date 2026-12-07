import { cn } from '../lib/cn';

export function EmailRow({
  selected = false,
  checked = false,
  onToggleCheck,
  onSelect,
  title,
  subtitle,
  badges,
  meta,
  actions,
  children,
}) {
  return (
    <div
      className={cn(
        'border-b border-border last:border-b-0 transition-colors',
        selected ? 'bg-teal-500/8' : 'bg-surface hover:bg-surface-2/60'
      )}
    >
      <div
        onClick={onSelect}
        className="flex items-start sm:items-center gap-3 px-4 py-3.5 cursor-pointer"
      >
        {onToggleCheck && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-center min-w-[32px] min-h-[32px] shrink-0"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={onToggleCheck}
              aria-label={`Select ${title}`}
              className="w-4 h-4 rounded border-border text-teal-500 focus:ring-teal-400 cursor-pointer"
            />
          </div>
        )}

        <div className="min-w-0 flex-1 grid grid-cols-1 md:grid-cols-12 gap-2 md:items-center">
          <div className="md:col-span-4 min-w-0 flex items-center gap-2">
            <span className="text-sm font-semibold text-text truncate">
              {title}
            </span>
          </div>

          <div className="md:col-span-5 min-w-0 flex flex-wrap items-center gap-1.5">
            {badges}
            {subtitle && (
              <span className="text-xs text-muted truncate">{subtitle}</span>
            )}
          </div>

          <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-2 text-xs text-muted">
            {meta && <span className="truncate">{meta}</span>}
            {actions && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 shrink-0"
              >
                {actions}
              </div>
            )}
          </div>
        </div>
      </div>

      {children && (
        <div className="px-4 pb-4 pt-2 border-t border-border/70 bg-surface-2/40">
          {children}
        </div>
      )}
    </div>
  );
}
