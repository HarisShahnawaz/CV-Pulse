import { toast } from 'sonner';
import { create } from 'zustand';

function getInitialDarkMode() {
  if (typeof window === 'undefined') return true;
  let saved;
  try {
    saved = window.localStorage.getItem('cvp_theme');
  } catch {
    saved = null;
  }

  let isDark = true;
  if (saved === 'light') {
    isDark = false;
  } else if (saved === 'dark') {
    isDark = true;
  } else if (
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    isDark = false;
  }

  document.documentElement.classList.toggle('dark', isDark);
  return isDark;
}

export const useUiStore = create((set) => ({
  darkMode: getInitialDarkMode(),
  sidebarOpen: false,
  sidebarCollapsed: false,
  searchQuery: '',
  counts: { cvs: 0, directory: 0, drafts: 0, sent: 0 },

  composeQueue: [],
  composeIndex: 0,
  isComposeOpen: false,

  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('cvp_theme', next ? 'dark' : 'light');
        } catch {
          // Ignore storage errors in restricted environments
        }
        document.documentElement.classList.toggle('dark', next);
      }
      return { darkMode: next };
    }),

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  toggleSidebarCollapsed: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setCounts: (partial) =>
    set((state) => ({ counts: { ...state.counts, ...partial } })),

  openComposer: (draftOrList) => {
    const list = Array.isArray(draftOrList) ? draftOrList : [draftOrList];
    if (list.length === 0) return;
    set({
      composeQueue: list,
      composeIndex: 0,
      isComposeOpen: true,
    });
  },

  closeComposer: () =>
    set({
      isComposeOpen: false,
      composeQueue: [],
      composeIndex: 0,
    }),

  setComposeIndex: (idx) =>
    set((state) => ({
      composeIndex: Math.max(
        0,
        Math.min(state.composeQueue.length - 1, idx)
      ),
    })),

  updateComposeDraft: (updated) =>
    set((state) => ({
      composeQueue: state.composeQueue.map((item) =>
        item._id === updated._id ? updated : item
      ),
    })),

  removeComposeDraft: (id) =>
    set((state) => {
      const remaining = state.composeQueue.filter((item) => item._id !== id);
      if (remaining.length === 0) {
        return { composeQueue: [], composeIndex: 0, isComposeOpen: false };
      }
      return {
        composeQueue: remaining,
        composeIndex: Math.min(state.composeIndex, remaining.length - 1),
      };
    }),

  addToast: ({ type = 'info', message }) => {
    if (!message) return;
    if (type === 'success') {
      toast.success(message);
    } else if (type === 'error') {
      toast.error(message);
    } else {
      toast(message);
    }
  },
}));
