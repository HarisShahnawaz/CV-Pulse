import { NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  FileEdit,
  FileText,
  LayoutDashboard,
  Pencil,
  Send,
  Settings,
  User,
  X,
} from 'lucide-react';
import { listApplications } from '../api/applications';
import { useUiStore } from '../store/uiStore';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/cvs', label: 'My CVs', icon: FileText, countKey: 'cvs' },
  { to: '/directory', label: 'HR Directory', icon: Building2, countKey: 'directory' },
  { to: '/drafts', label: 'Drafts', icon: FileEdit, countKey: 'drafts' },
  { to: '/sent', label: 'Sent', icon: Send, countKey: 'sent' },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const navigate = useNavigate();
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  const addToast = useUiStore((s) => s.addToast);
  const openComposer = useUiStore((s) => s.openComposer);
  const counts = useUiStore((s) => s.counts);

  async function handleComposeClick() {
    setSidebarOpen(false);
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
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#F6F8FC] dark:bg-slate-950 flex flex-col px-3 py-4 transition-transform duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-2 mb-4 lg:hidden">
          <span className="font-semibold text-slate-900 dark:text-slate-100">CV-Pulse</span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleComposeClick}
          className="flex items-center gap-3 w-fit px-5 py-3.5 mb-5 rounded-2xl bg-[#C2E7FF] hover:bg-[#b2dcfa] dark:bg-blue-600 dark:hover:bg-blue-500 hover:shadow-md text-[#001D35] dark:text-white font-medium text-sm transition cursor-pointer shadow-sm"
        >
          <Pencil className="w-4 h-4" />
          <span>Compose</span>
        </button>

        <nav className="flex-1 space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badgeCount = item.countKey
              ? counts[item.countKey]
              : item.count;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-4 py-2.5 rounded-full text-sm transition ${
                    isActive
                      ? 'bg-[#D3E3FD] dark:bg-blue-950 text-[#041E49] dark:text-blue-200 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 font-medium'
                  }`
                }
              >
                <span className="flex items-center gap-3.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof badgeCount === 'number' && (
                  <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {badgeCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="px-4 pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Score your CV. Apply in one click.
        </div>
      </aside>
    </>
  );
}
