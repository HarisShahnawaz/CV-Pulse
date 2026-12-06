import { useId } from 'react';
import { cn } from '../../lib/cn';

const FIELD_BASE =
  'w-full rounded-xl bg-surface border border-border px-3.5 text-base sm:text-sm text-text placeholder:text-muted/70 transition focus:outline-none focus:ring-2 focus:ring-teal-400/50 focus:border-teal-500 disabled:opacity-50';

export function Input({ label, error, hint, className, id, ...props }) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-muted"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          FIELD_BASE,
          'min-h-[44px] sm:min-h-[40px]',
          error && 'border-danger focus:ring-danger/40 focus:border-danger',
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

export function Select({ label, error, hint, className, id, children, ...props }) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-medium text-muted"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          FIELD_BASE,
          'min-h-[44px] sm:min-h-[40px]',
          error && 'border-danger focus:ring-danger/40 focus:border-danger',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

export function Textarea({ label, error, hint, className, id, ...props }) {
  const autoId = useId();
  const areaId = id || autoId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={areaId}
          className="block text-xs font-medium text-muted"
        >
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        className={cn(
          FIELD_BASE,
          'py-2.5 leading-relaxed',
          error && 'border-danger focus:ring-danger/40 focus:border-danger',
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}
