import { cn } from '../../lib/cn';

export function Avatar({ src, name, email, size = 'md', className }) {
  const initials = (name || email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sizeClass =
    size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-9 h-9 text-xs';

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        referrerPolicy="no-referrer"
        className={cn(
          'rounded-full object-cover border border-border shrink-0',
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        'rounded-full bg-teal-500/20 border border-teal-500/40 text-accent-text font-semibold flex items-center justify-center shrink-0',
        sizeClass,
        className
      )}
    >
      {initials}
    </div>
  );
}
