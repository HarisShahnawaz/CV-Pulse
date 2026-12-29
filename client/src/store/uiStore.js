import { toast } from 'sonner';
import { create } from 'zustand';

if (typeof document !== 'undefined') {
  document.documentElement.classList.remove('dark');
}

export const useUiStore = create((set) => ({
  sidebarOpen: false,
  sidebarCollapsed: false,
  searchQuery: '',
  counts: { cvs: 0, directory: 0, drafts: 0, sent: 0 },

  composeQueue: [],
  composeIndex: 0,
  isComposeOpen: false,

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
