import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  FileText,
  LayoutDashboard,
  Pencil,
  Send,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { listApplications } from '../api/applications';
import { cn } from '../lib/cn';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { Button, Chip } from './ui';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/cvs', label: 'My CVs', icon: FileText, countKey: 'cvs' },
  {
    to: '/directory',
    label: 'HR Directory',
    icon: Building2,
    countKey: 'directory',
  },
  { to: '/drafts', label: 'Drafts', icon: FileEdit, countKey: 'drafts' },
  { to: '/sent', label: 'Sent', icon: Send, countKey: 'sent' },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const addToast = useUiStore((s) => s.addToast);
  const openComposer = useUiStore((s) => s.openComposer);
  const counts = useUiStore((s) => s.counts);

  async function handleComposeClick() {
    try {
      const drafts = await listApplications('draft');
      if (drafts.length > 0) {
        openComposer(drafts);
        return;
      }
      addToast({
        type: 'info',
        message: 'Pick a company in the HR Directory to start a cover letter draft.',
      });
      navigate('/directory');
    } catch {
      navigate('/directory');
    }
  }

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        'hidden sm:flex flex-col shrink-0 sticky top-16 h-[calc(100dvh-4rem)] cvp-glass border-y-0 border-l-0 rounded-none py-4 transition-[width] duration-200',
        // Tablet (640-1023px) collapses to icons; desktop (>=1024px) respects user toggle
        sidebarCollapsed ? 'w-[76px] px-2.5' : 'w-[76px] lg:w-64 px-2.5 lg:px-3.5'
      )}
    >
      <div className="mb-5 flex items-center justify-between gap-2">
        <motion.div
          whileHover={{ rotate: [0, -6, 6, 0] }}
          transition={{ duration: 0.35 }}
          className={cn(!sidebarCollapsed && 'lg:flex-1')}
        >
          <Button
            variant="primary"
            size="md"
            onClick={handleComposeClick}
            leftIcon={Pencil}
            className={cn(
              'w-full justify-center',
              !sidebarCollapsed && 'lg:justify-start lg:px-4'
            )}
            aria-label="Compose cover letter"
          >
            <span className={cn('hidden', !sidebarCollapsed && 'lg:inline')}>
              Compose
            </span>
          </Button>
        </motion.div>

        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-text hover:bg-surface-2 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-1" aria-label="Primary navigation">
        {(user?.isAdmin
          ? [...NAV_ITEMS, { to: '/admin', label: 'Admin', icon: ShieldCheck }]
          : NAV_ITEMS
        ).map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.to;
          const badgeCount = item.countKey ? counts[item.countKey] : undefined;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              title={item.label}
              className={cn(
                'relative flex items-center justify-center lg:justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-11',
                sidebarCollapsed && 'lg:justify-center',
                isActive
                  ? 'text-text'
                  : 'text-muted hover:text-text hover:bg-surface-2/70'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-surface-2 border border-accent/30 shadow-xs"
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-accent"
                  />
                </motion.span>
              )}

              <span className="relative z-10 flex items-center gap-3 min-w-0">
                <Icon
                  className={cn(
                    'w-4 h-4 shrink-0',
                    isActive ? 'text-accent-text' : 'text-muted'
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'hidden truncate',
                    !sidebarCollapsed && 'lg:inline'
                  )}
                >
                  {item.label}
                </span>
              </span>

              {typeof badgeCount === 'number' && (
                <Chip
                  variant={isActive ? 'accent' : 'neutral'}
                  className={cn(
                    'relative z-10 hidden tabular-nums text-[11px] px-2 py-0',
                    !sidebarCollapsed && 'lg:inline-flex'
                  )}
                >
                  {badgeCount}
                </Chip>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div
        className={cn(
          'hidden pt-4 mt-4 border-t border-border px-2 text-xs text-muted',
          !sidebarCollapsed && 'lg:block'
        )}
      >
        Score your CV. Apply in one click.
      </div>
    </aside>
  );
}
