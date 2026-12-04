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
      className={`border-b border-slate-100 dark:border-slate-800 last:border-b-0 transition ${
        selected
          ? 'bg-[#EAF1FB]/70 dark:bg-blue-950/30'
          : 'bg-white dark:bg-slate-900 hover:bg-slate-50/90 dark:hover:bg-slate-800/60'
      }`}
    >
      <div
        onClick={onSelect}
        className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-3 cursor-pointer"
      >
        {onToggleCheck && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center shrink-0"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={onToggleCheck}
              aria-label={`Select ${title}`}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
          </div>
        )}

        <div className="min-w-0 flex-1 grid grid-cols-1 md:grid-cols-12 gap-2 md:items-center">
          <div className="md:col-span-4 min-w-0 flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </span>
          </div>

          <div className="md:col-span-5 min-w-0 flex flex-wrap items-center gap-1.5">
            {badges}
            {subtitle && (
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {subtitle}
              </span>
            )}
          </div>

          <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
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
        <div className="px-4 pb-4 pt-1 border-t border-slate-100/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
          {children}
        </div>
      )}
    </div>
  );
}
