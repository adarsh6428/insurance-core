import { create } from 'zustand'

interface GHIDemoState {
    isDemoMode: boolean
    toggleDemoMode: () => void
    setDemoMode: (value: boolean) => void
}

export const useGHIDemoStore = create<GHIDemoState>()((set) => ({
    isDemoMode: false,

    toggleDemoMode: () => {
        set((state) => ({ isDemoMode: !state.isDemoMode }))
    },

    setDemoMode: (value: boolean) => {
        set({ isDemoMode: value })
    },
}))

/** Non-React getter for use in service files */
export function getGHIDemoMode(): boolean {
    return useGHIDemoStore.getState().isDemoMode
}
