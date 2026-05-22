/**
 * UI Store - UI state management (sidebar, loading, toast, modal)
 */
import { create } from 'zustand';
import { storage } from '../hooks/useStorage';

// Message Modal Type
export type MessageType = 'success' | 'error' | 'warning' | 'info';

export interface MessageModalData {
  type: MessageType;
  title?: string;
  message: string;
  details?: string[];
  onClose?: () => void;
}

// Toast durations by type (all 3 seconds)
const TOAST_DURATIONS: Record<MessageType, number> = {
  success: 3000,
  info: 3000,
  warning: 3000,
  error: 3000,
};

interface UIState {
  sidebarOpen: boolean;
  loading: boolean;
  toast: { message: string; type: MessageType } | null;
  toastTimeoutId: ReturnType<typeof setTimeout> | null;
  modal: MessageModalData | null;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setLoading: (loading: boolean) => void;
  showToast: (message: string, type: MessageType, duration?: number) => void;
  hideToast: () => void;
  showModal: (data: MessageModalData) => void;
  hideModal: () => void;
}

// Initialize sidebar state: check storage, fallback to screen-size-aware default
const getInitialSidebarState = (): boolean => {
  // Check storage for user preference (using centralized storage)
  const stored = storage.getData<string>('sidebarOpen', null, 'local');
  if (stored !== null) {
    return stored === 'true';
  }
  // No preference stored - default based on screen size (open on desktop, closed on mobile)
  // Use 1024px as lg breakpoint
  return typeof window !== 'undefined' && window.innerWidth >= 1024;
};

export const useUIStore = create<UIState>((set, get) => ({
  sidebarOpen: getInitialSidebarState(),
  loading: false,
  toast: null,
  toastTimeoutId: null,
  modal: null,
  toggleSidebar: () => set((state) => {
    const newState = !state.sidebarOpen;
    storage.setData('sidebarOpen', String(newState), 'local');
    return { sidebarOpen: newState };
  }),
  setSidebarOpen: (open) => {
    storage.setData('sidebarOpen', String(open), 'local');
    set({ sidebarOpen: open });
  },
  setLoading: (loading) => set({ loading }),
  showToast: (message, type, duration) => {
    // Clear any existing timeout to prevent premature hiding
    const existingTimeout = get().toastTimeoutId;
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    const toastDuration = duration ?? TOAST_DURATIONS[type];
    const timeoutId = setTimeout(() => set({ toast: null, toastTimeoutId: null }), toastDuration);
    set({ toast: { message, type }, toastTimeoutId: timeoutId });
  },
  hideToast: () => {
    const existingTimeout = get().toastTimeoutId;
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }
    set({ toast: null, toastTimeoutId: null });
  },
  showModal: (data) => set({ modal: data }),
  hideModal: () => set((state) => {
    state.modal?.onClose?.();
    return { modal: null };
  }),
}));
