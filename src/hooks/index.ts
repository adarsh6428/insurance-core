/**
 * Hooks index - Central export for all custom hooks
 */

// Form validation hook
export { useFormValidation } from './useFormValidation'
export type {
    ValidationRule,
    ValidationSchema,
    ValidationErrors,
} from './useFormValidation'

// Form handler hook (consolidated form state management)
export { useFormHandler } from './useFormHandler'
export type { FormHandlerOptions, FormHandlerReturn } from './useFormHandler'

// Array field hook (companion to useFormHandler for array field management)
export { useArrayField } from './useArrayField'
export type { UseArrayFieldOptions, UseArrayFieldReturn } from './useArrayField'

// Listing filters hook (search, filters, pagination)
export { useListingFilters } from './useListingFilters'
export type {
    ListingFiltersOptions,
    ListingFiltersReturn,
} from './useListingFilters'

// Storage hook
export { useStorage } from './useStorage'

// UI utility hooks
export { useBodyScrollLock } from './useBodyScrollLock'
export { useDarkMode } from './useDarkMode'
export { useDebouncedValue } from './useDebouncedValue'

// Navigation hooks
export { useGoBack } from './useGoBack'

// Wizard hooks
export { useWizardState } from './useWizardState'
export type { WizardStateConfig, WizardState } from './useWizardState'
export { useWizardValidation } from './useWizardValidation'

// Route parameter hooks
export { useQuoteRouteParams } from './useQuoteRouteParams'
export type { QuoteRouteParams } from './useQuoteRouteParams'

// Query hooks
export { useApplicationsList } from './queries/useApplicationsList'
export { useLobSubLobMaster } from './queries/useLobSubLobMaster'
export { useProductsList } from './queries/useProductsList'
export { useTermsAndConditions } from './queries/useTermsAndConditions'
export { useStpRules } from './queries/useStpRules'
export { useQuotationDetail } from './queries/useQuotationDetail'
export { useProductConfigQuery } from './queries/useProductConfigQuery'
export {
    useWorkspaceQuery,
    workspaceQueryKeys,
    type WorkspaceTab,
    type WorkspaceQueryResult,
} from './queries/useWorkspaceQuery'
export { useBankNames, useIfscLookup } from './queries/useIfscLookup'
export { useIfscAutoFill } from './useIfscAutoFill'
export type {
    UseIfscAutoFillOptions,
    UseIfscAutoFillReturn,
    IfscAutoFillResult,
} from './useIfscAutoFill'

// Mutation hooks
export { useSaveTermsAndConditions } from './mutations/useTermsAndConditionsMutations'

// Workflow hooks
export { useNewBusinessWorkflow, determineWorkflowStatus } from './workflows'
export type {
    NewBusinessWorkflowOptions,
    NewBusinessWorkflowState,
    WorkflowFinalStatus,
} from './workflows'

// Auto-save hook
export { useAutoSave, DraftRecoveryBanner } from './useAutoSave'
export type { AutoSaveOptions } from './useAutoSave'

// Optimistic mutations
export {
    useOptimisticMutation,
    createOptimisticListUpdate,
    createOptimisticDetailUpdate,
} from './useOptimisticMutation'
export type { OptimisticMutationOptions } from './useOptimisticMutation'

// Template Access (Licence-based - UI visibility)
export {
    usePermission,
    usePermissions as useTemplatePermissions,
} from './usePermission'
