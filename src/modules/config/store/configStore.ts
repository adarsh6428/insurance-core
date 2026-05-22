/**
 * Config Store
 * Zustand store for Config module state management
 */

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
    ProductMaster,
    ProductKeyword,
    Formula,
    ValidationRule,
} from '../types'

// ============================================================================
// Store Types
// ============================================================================

interface ConfigStore {
    // === Context Selection ===
    selectedProductId: number | null
    selectedProduct: ProductMaster | null
    selectedVersion: number | null

    // === Product Wizard State ===
    productWizardOpen: boolean
    productWizardMode: 'create' | 'edit'
    productWizardStep: number

    // === Keyword Editor State ===
    keywordModalOpen: boolean
    editingKeyword: ProductKeyword | null
    keywordModalTab:
        | 'basic'
        | 'listValues'
        | 'dependencies'
        | 'depListValues'
        | 'customProps'

    // === Formula Editor State ===
    formulaModalOpen: boolean
    editingFormula: Formula | null

    // === Rule Editor State ===
    ruleModalOpen: boolean
    editingRule: ValidationRule | null

    // === Clone Modal State ===
    cloneModalOpen: boolean
    cloneSourceProduct: ProductMaster | null

    // === Unsaved Changes Tracking ===
    hasUnsavedChanges: boolean
    unsavedSections: string[]

    // === Actions ===
    // Product Selection
    setSelectedProduct: (product: ProductMaster | null) => void
    setSelectedProductId: (productId: number | null) => void
    setSelectedVersion: (version: number | null) => void
    clearSelectedProduct: () => void

    // Product Wizard
    openProductWizard: (
        mode: 'create' | 'edit',
        product?: ProductMaster
    ) => void
    closeProductWizard: () => void
    setProductWizardStep: (step: number) => void

    // Keyword Modal
    openKeywordModal: (
        keyword?: ProductKeyword,
        tab?: ConfigStore['keywordModalTab']
    ) => void
    closeKeywordModal: () => void
    setKeywordModalTab: (tab: ConfigStore['keywordModalTab']) => void

    // Formula Modal
    openFormulaModal: (formula?: Formula) => void
    closeFormulaModal: () => void

    // Rule Modal
    openRuleModal: (rule?: ValidationRule) => void
    closeRuleModal: () => void

    // Clone Modal
    openCloneModal: (product: ProductMaster) => void
    closeCloneModal: () => void

    // Unsaved Changes
    markDirty: (section: string) => void
    markClean: (section: string) => void
    clearAllDirty: () => void

    // Reset
    resetStore: () => void
}

// ============================================================================
// Initial State
// ============================================================================

const initialState = {
    // Context
    selectedProductId: null,
    selectedProduct: null,
    selectedVersion: null,

    // Product Wizard
    productWizardOpen: false,
    productWizardMode: 'create' as const,
    productWizardStep: 0,

    // Keyword Modal
    keywordModalOpen: false,
    editingKeyword: null,
    keywordModalTab: 'basic' as const,

    // Formula Modal
    formulaModalOpen: false,
    editingFormula: null,

    // Rule Modal
    ruleModalOpen: false,
    editingRule: null,

    // Clone Modal
    cloneModalOpen: false,
    cloneSourceProduct: null,

    // Unsaved Changes
    hasUnsavedChanges: false,
    unsavedSections: [] as string[],
}

// ============================================================================
// Store Implementation
// ============================================================================

export const useConfigStore = create<ConfigStore>()(
    persist(
        (set) => ({
            ...initialState,

            // === Product Selection ===
            setSelectedProduct: (product) =>
                set({
                    selectedProduct: product,
                    selectedProductId: product?.productid ?? null,
                    selectedVersion: product?.version ?? null,
                }),

            setSelectedProductId: (productId) =>
                set({ selectedProductId: productId }),

            setSelectedVersion: (version) => set({ selectedVersion: version }),

            clearSelectedProduct: () =>
                set({
                    selectedProduct: null,
                    selectedProductId: null,
                    selectedVersion: null,
                }),

            // === Product Wizard ===
            openProductWizard: (mode, product) =>
                set({
                    productWizardOpen: true,
                    productWizardMode: mode,
                    productWizardStep: 0,
                    selectedProduct: product ?? null,
                    selectedProductId: product?.productid ?? null,
                }),

            closeProductWizard: () =>
                set({
                    productWizardOpen: false,
                    productWizardStep: 0,
                }),

            setProductWizardStep: (step) => set({ productWizardStep: step }),

            // === Keyword Modal ===
            openKeywordModal: (keyword, tab = 'basic') =>
                set({
                    keywordModalOpen: true,
                    editingKeyword: keyword ?? null,
                    keywordModalTab: tab,
                }),

            closeKeywordModal: () =>
                set({
                    keywordModalOpen: false,
                    editingKeyword: null,
                    keywordModalTab: 'basic',
                }),

            setKeywordModalTab: (tab) => set({ keywordModalTab: tab }),

            // === Formula Modal ===
            openFormulaModal: (formula) =>
                set({
                    formulaModalOpen: true,
                    editingFormula: formula ?? null,
                }),

            closeFormulaModal: () =>
                set({
                    formulaModalOpen: false,
                    editingFormula: null,
                }),

            // === Rule Modal ===
            openRuleModal: (rule) =>
                set({
                    ruleModalOpen: true,
                    editingRule: rule ?? null,
                }),

            closeRuleModal: () =>
                set({
                    ruleModalOpen: false,
                    editingRule: null,
                }),

            // === Clone Modal ===
            openCloneModal: (product) =>
                set({
                    cloneModalOpen: true,
                    cloneSourceProduct: product,
                }),

            closeCloneModal: () =>
                set({
                    cloneModalOpen: false,
                    cloneSourceProduct: null,
                }),

            // === Unsaved Changes ===
            markDirty: (section) =>
                set((state) => ({
                    hasUnsavedChanges: true,
                    unsavedSections: state.unsavedSections.includes(section)
                        ? state.unsavedSections
                        : [...state.unsavedSections, section],
                })),

            markClean: (section) =>
                set((state) => {
                    const newSections = state.unsavedSections.filter(
                        (s) => s !== section
                    )
                    return {
                        unsavedSections: newSections,
                        hasUnsavedChanges: newSections.length > 0,
                    }
                }),

            clearAllDirty: () =>
                set({
                    hasUnsavedChanges: false,
                    unsavedSections: [],
                }),

            // === Reset ===
            resetStore: () => set(initialState),
        }),
        {
            name: 'config-store',
            storage: createJSONStorage(() => sessionStorage),
            // Only persist context selection, not modal states
            partialize: (state) => ({
                selectedProductId: state.selectedProductId,
                selectedVersion: state.selectedVersion,
            }),
        }
    )
)

export default useConfigStore
