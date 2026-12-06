import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  LogOut,
  Mail,
  Search,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/cn';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { Avatar, Chip, ThemeToggle } from './ui';

export function Topbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const gmailConnected = Boolean(user?.gmail?.connected);

  return (
    <header className="sticky top-0 z-30 bg-bg/85 backdrop-blur-md border-b border-border">
      <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 rounded-xl"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 text-[#042321] flex items-center justify-center shadow-[0_0_20px_rgba(20,184,166,0.25)]">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold font-display tracking-tight text-text">
            CV-Pulse
          </span>
        </Link>

        <div className="flex-1 max-w-xl hidden sm:block">
          <div className="relative">
            <Search
              className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search companies, roles, or sent applications..."
              aria-label="Search companies, roles, or sent applications"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-surface border border-border focus:outline-none focus:ring-2 focus:ring-teal-400/50 focus:border-teal-500 text-sm text-text placeholder:text-muted/70 transition"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className="sm:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-text cursor-pointer"
            aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
          >
            {mobileSearchOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Search className="w-4 h-4" />
            )}
          </button>

          <Link
            to="/settings"
            className="hidden md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 rounded-full"
            title={
              gmailConnected
                ? 'Gmail sending permission connected'
                : 'Connect Gmail in Settings'
            }
          >
            <Chip
              variant={gmailConnected ? 'teal' : 'neutral'}
              className="py-1.5 px-3 hover:border-teal-500/40 transition-colors"
            >
              {gmailConnected ? (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{gmailConnected ? 'Gmail connected' : 'Connect Gmail'}</span>
            </Chip>
          </Link>

          <ThemeToggle />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className={cn(
                'min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-full hover:ring-2 hover:ring-teal-400/40 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60'
              )}
              aria-label="Account menu"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <Avatar
                src={user?.avatar}
                name={user?.name}
                email={user?.email}
                size="sm"
              />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-2 w-64 rounded-2xl bg-surface border border-border shadow-2xl py-2 z-50"
                >
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-sm font-semibold text-text truncate">
                      {user?.name}
                    </p>
                    <p className="text-xs text-muted truncate">{user?.email}</p>
                  </div>
                  <Link
                    role="menuitem"
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-4 text-sm text-text hover:bg-surface-2 transition"
                  >
                    <User className="w-4 h-4 text-muted" aria-hidden="true" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    role="menuitem"
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-4 text-sm text-text hover:bg-surface-2 transition"
                  >
                    <Settings className="w-4 h-4 text-muted" aria-hidden="true" />
                    <span>Settings &amp; Privacy</span>
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-4 text-sm text-danger hover:bg-danger/10 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="sm:hidden overflow-hidden border-t border-border px-4 py-2.5"
          >
            <div className="relative">
              <Search
                className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search companies, roles..."
                aria-label="Search companies, roles, or sent applications"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-surface border border-border text-base text-text placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
