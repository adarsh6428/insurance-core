/**
 * GTL Store - Cross-page state for Group Term Life module
 *
 * Lean Zustand store for state that needs to persist across GTL pages
 * (workspace, quotation detail, wizard). Form state stays in the wizard.
 */
import { create } from 'zustand'

import { GTL_PLAN_LIMITS } from '../constants/gtl'
import type {
    IGTLPlanVariant,
    IGTLRateTableSet,
    IGTLClaimsExperienceData,
    IGTLBuhlmannResult,
} from '../types/gtl.types'

interface GTLQuotationRef {
    quotationid: string
    quotationgroupid: string
    proposerName?: string
    status: string
}

interface GTLStoreState {
    /** Currently selected/active quotation reference */
    activeQuotation: GTLQuotationRef | null

    /** User's current role context for workflow */
    activeRole: 'AGENT' | 'UW' | 'BROKER'

    /** Workspace filter preferences (persisted across navigation) */
    workspaceFilters: {
        statusFilter: string
        searchTerm: string
    }

    /** Plan variants in the current quotation group */
    planVariants: IGTLPlanVariant[]

    /** Currently active plan ID (quotationid) for editing */
    activePlanId: string | null

    /** Plan IDs selected for comparison */
    comparisonPlanIds: string[]

    /** Whether the comparison drawer is open */
    isComparisonOpen: boolean

    /** Whether the user is in plan edit view */
    isEditingPlan: boolean

    /** Quotation IDs created as empty DRAFTs (not yet saved with RISKPAGE) */
    freshDraftIds: string[]

    /** Shared rate table set for per-member calculations */
    rateTableSet: IGTLRateTableSet | null

    /** Shared claims experience data */
    claimsExperience: IGTLClaimsExperienceData | null

    /** Shared Buhlmann credibility result */
    buhlmannResult: IGTLBuhlmannResult | null

    /** Set the active quotation context */
    setActiveQuotation: (quotation: GTLQuotationRef | null) => void

    /** Set the active role */
    setActiveRole: (role: 'AGENT' | 'UW' | 'BROKER') => void

    /** Update workspace filters */
    setWorkspaceFilters: (
        filters: Partial<GTLStoreState['workspaceFilters']>
    ) => void

    /** Replace all plan variants */
    setPlanVariants: (plans: IGTLPlanVariant[]) => void

    /** Add a single plan variant */
    addPlanVariant: (plan: IGTLPlanVariant) => void

    /** Update a plan variant by quotationid */
    updatePlanVariant: (
        quotationid: string,
        updates: Partial<IGTLPlanVariant>
    ) => void

    /** Remove a plan variant by quotationid */
    removePlanVariant: (quotationid: string) => void

    /** Set the active plan ID */
    setActivePlanId: (planId: string | null) => void

    /** Set whether user is in plan editing mode */
    setIsEditingPlan: (editing: boolean) => void

    /** Toggle a plan for comparison selection */
    toggleComparisonPlan: (planId: string) => void

    /** Set the comparison drawer open state */
    setComparisonOpen: (isOpen: boolean) => void

    /** Register a freshly created DRAFT quotation ID */
    addFreshDraftId: (id: string) => void

    /** Set rate table set */
    setRateTableSet: (rateTableSet: IGTLRateTableSet | null) => void

    /** Set claims experience data */
    setClaimsExperience: (data: IGTLClaimsExperienceData | null) => void

    /** Set Buhlmann credibility result */
    setBuhlmannResult: (result: IGTLBuhlmannResult | null) => void

    /** Clear comparison selections */
    clearComparison: () => void

    /** Reset store to initial state */
    reset: () => void
}

const initialState = {
    activeQuotation: null,
    activeRole: 'AGENT' as const,
    workspaceFilters: {
        statusFilter: '',
        searchTerm: '',
    },
    planVariants: [] as IGTLPlanVariant[],
    activePlanId: null as string | null,
    comparisonPlanIds: [] as string[],
    isComparisonOpen: false,
    isEditingPlan: false,
    freshDraftIds: [] as string[],
    rateTableSet: null as IGTLRateTableSet | null,
    claimsExperience: null as IGTLClaimsExperienceData | null,
    buhlmannResult: null as IGTLBuhlmannResult | null,
}

export const useGTLStore = create<GTLStoreState>((set) => ({
    ...initialState,

    setActiveQuotation: (quotation) => set({ activeQuotation: quotation }),

    setActiveRole: (role) => set({ activeRole: role }),

    setWorkspaceFilters: (filters) =>
        set((state) => ({
            workspaceFilters: { ...state.workspaceFilters, ...filters },
        })),

    setPlanVariants: (plans) => set({ planVariants: plans }),

    addPlanVariant: (plan) =>
        set((state) => ({ planVariants: [...state.planVariants, plan] })),

    updatePlanVariant: (quotationid, updates) =>
        set((state) => ({
            planVariants: state.planVariants.map((p) =>
                p.quotationid === quotationid ? { ...p, ...updates } : p
            ),
        })),

    removePlanVariant: (quotationid) =>
        set((state) => ({
            planVariants: state.planVariants.filter(
                (p) => p.quotationid !== quotationid
            ),
        })),

    setActivePlanId: (planId) => set({ activePlanId: planId }),

    setIsEditingPlan: (editing) => set({ isEditingPlan: editing }),

    toggleComparisonPlan: (planId) =>
        set((state) => {
            const isSelected = state.comparisonPlanIds.includes(planId)
            if (isSelected) {
                return {
                    comparisonPlanIds: state.comparisonPlanIds.filter(
                        (id) => id !== planId
                    ),
                }
            }
            if (state.comparisonPlanIds.length >= GTL_PLAN_LIMITS.MAX_COMPARE) {
                return state
            }
            return { comparisonPlanIds: [...state.comparisonPlanIds, planId] }
        }),

    addFreshDraftId: (id) =>
        set((state) => ({
            freshDraftIds: [...state.freshDraftIds.slice(-49), id],
        })),

    setRateTableSet: (rateTableSet) => set({ rateTableSet }),

    setClaimsExperience: (claimsExperience) => set({ claimsExperience }),

    setBuhlmannResult: (buhlmannResult) => set({ buhlmannResult }),

    setComparisonOpen: (isOpen) => set({ isComparisonOpen: isOpen }),

    clearComparison: () =>
        set({ comparisonPlanIds: [], isComparisonOpen: false }),

    reset: () => set(initialState),
}))
