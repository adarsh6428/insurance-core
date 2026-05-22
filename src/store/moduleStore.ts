/**
 * Module Store - Module selection state management
 *
 * Manages which module (Product, Banking, Reinsurance) the user has selected.
 * Persisted to sessionStorage so module selection survives page refresh.
 */
import { useState, useEffect } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { ModuleId, ModuleState } from '@/types/module.types'
import { queryClient } from '@/lib/queryClient'

export const useModuleStore = create<ModuleState>()(
    persist(
        (set, get) => ({
            selectedModule: null,

            setSelectedModule: (moduleId: ModuleId) => {
                const current = get().selectedModule
                // Clear React Query cache if switching modules
                if (current && current !== moduleId) {
                    queryClient.clear()
                }
                set({ selectedModule: moduleId })
            },

            clearSelectedModule: () => {
                set({ selectedModule: null })
            },
        }),
        {
            name: 'module-storage',
            storage: createJSONStorage(() => sessionStorage),
        }
    )
)

/**
 * Check if the module store has been hydrated from sessionStorage
 */
export const useModuleHasHydrated = () => {
    const [hasHydrated, setHasHydrated] = useState(
        useModuleStore.persist.hasHydrated()
    )

    useEffect(() => {
        const unsubscribe = useModuleStore.persist.onFinishHydration(() => {
            setHasHydrated(true)
        })
        return unsubscribe
    }, [])

    return hasHydrated
}

/**
 * Get the currently selected module (for use outside React components)
 */
export const getSelectedModule = (): ModuleId | null => {
    return useModuleStore.getState().selectedModule
}
