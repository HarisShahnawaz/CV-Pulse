import { Moon, Sun } from 'lucide-react';
import { useUiStore } from '../../store/uiStore';
import { cn } from '../../lib/cn';

export function ThemeToggle({ className }) {
  const darkMode = useUiStore((s) => s.darkMode);
  const toggleDarkMode = useUiStore((s) => s.toggleDarkMode);

  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      className={cn(
        'min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 inline-flex items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-2 text-muted hover:text-text transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60',
        className
      )}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
