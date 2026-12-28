import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  FileEdit,
  FileText,
  LayoutDashboard,
  Pencil,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { listApplications } from '../api/applications';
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
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const counts = useUiStore((s) => s.counts);
  const addToast = useUiStore((s) => s.addToast);
  const openComposer = useUiStore((s) => s.openComposer);

  async function handleFabClick() {
    try {
      const drafts = await listApplications('draft');
      if (drafts.length > 0) {
        openComposer(drafts);
        return;
      }
      addToast({
        type: 'info',
        message: 'Pick a company in the HR Directory to start a draft.',
      });
      navigate('/directory');
    } catch {
      navigate('/directory');
    }
  }

  return (
    <>
      <motion.button
        type="button"
        onClick={handleFabClick}
        whileTap={{ scale: 0.95 }}
        className="sm:hidden fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 min-h-12 px-4 rounded-full bg-linear-to-b from-accent-hover to-accent text-on-accent font-semibold text-sm inline-flex items-center gap-2 cvp-primary-glow cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        aria-label="Compose cover letter"
      >
        <Pencil className="w-4 h-4" aria-hidden="true" />
        <span>Compose</span>
      </motion.button>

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
    </>
  );
}
