/**
 * Motor Store — Cross-page state for Motor Insurance module
 *
 * Lean Zustand store for state that persists across Motor pages.
 * Form/wizard state lives in useMotorWizardFlow.
 */
import { create } from 'zustand'

import type {
    IMotorQuotationRef,
    IMotorWorkspaceFilters,
    MotorRole,
} from '../types/motor.types'

interface MotorStoreState {
    /** Currently selected/active quotation reference */
    activeQuotation: IMotorQuotationRef | null

    /** User's current role context */
    activeRole: MotorRole

    /** Workspace filter preferences (persisted across navigation) */
    workspaceFilters: IMotorWorkspaceFilters

    // ─── Actions ──────────────────────────────────────────────────────────

    setActiveQuotation: (quotation: IMotorQuotationRef | null) => void
    setActiveRole: (role: MotorRole) => void
    setWorkspaceFilters: (filters: Partial<IMotorWorkspaceFilters>) => void
    reset: () => void
}

const initialWorkspaceFilters: IMotorWorkspaceFilters = {
    segment: '',
    status: '',
    search: '',
    dateFrom: '',
    dateTo: '',
}

const initialState = {
    activeQuotation: null as IMotorQuotationRef | null,
    activeRole: 'AGENT' as MotorRole,
    workspaceFilters: initialWorkspaceFilters,
}

export const useMotorStore = create<MotorStoreState>((set) => ({
    ...initialState,

    setActiveQuotation: (quotation) => set({ activeQuotation: quotation }),

    setActiveRole: (role) => set({ activeRole: role }),

    setWorkspaceFilters: (filters) =>
        set((state) => ({
            workspaceFilters: { ...state.workspaceFilters, ...filters },
        })),

    reset: () => set(initialState),
}))
