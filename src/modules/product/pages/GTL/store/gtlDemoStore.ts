import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface GTLDemoState {
    isDemoMode: boolean
    toggleDemoMode: () => void
    setDemoMode: (value: boolean) => void
}

export const useGTLDemoStore = create<GTLDemoState>()(
    persist(
        (set) => ({
            isDemoMode: true,

            toggleDemoMode: () => {
                set((state) => ({ isDemoMode: !state.isDemoMode }))
            },

            setDemoMode: (value: boolean) => {
                set({ isDemoMode: value })
            },
        }),
        {
            name: 'gtl-demo-store',
            storage: createJSONStorage(() => sessionStorage),
            version: 1,
        }
    )
)

/** Non-React getter for use in service files */
export function getGTLDemoMode(): boolean {
    return useGTLDemoStore.getState().isDemoMode
}
