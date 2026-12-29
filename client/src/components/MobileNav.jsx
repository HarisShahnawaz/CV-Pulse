import { NavLink, useLocation } from 'react-router-dom';
import {
  Building2,
  FileEdit,
  FileText,
  LayoutDashboard,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/cvs', label: 'CVs', icon: FileText, countKey: 'cvs' },
  { to: '/directory', label: 'Directory', icon: Building2 },
  { to: '/drafts', label: 'Drafts', icon: FileEdit, countKey: 'drafts' },
  { to: '/sent', label: 'Sent', icon: Send, countKey: 'sent' },
];

export function MobileNav() {
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const counts = useUiStore((s) => s.counts);

  return (
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border pb-[env(safe-area-inset-bottom)]"
      >
        <div className={cn('grid', user?.isAdmin ? 'grid-cols-6' : 'grid-cols-5')}>
          {(user?.isAdmin
            ? [...MOBILE_TABS, { to: '/admin', label: 'Admin', icon: ShieldCheck }]
            : MOBILE_TABS
          ).map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.to;
            const badge = tab.countKey ? counts[tab.countKey] : 0;

            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                  active ? 'text-accent-text' : 'text-muted'
                )}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  {badge > 0 && (
                    <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-accent text-on-accent text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {badge}
                    </span>
                  )}
                </div>
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-accent"
                  />
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
  );
}
