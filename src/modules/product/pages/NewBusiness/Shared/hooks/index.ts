/**
 * Shared Hooks — NewBusiness Wizard Infrastructure
 * Used by both Quote and Proposal wizards across all LOBs.
 */

// Step field handler hook
export { useStepFieldHandler } from './useStepFieldHandler'
export type {
    StepFieldHandlerConfig,
    StepFieldHandlerResult,
} from './useStepFieldHandler'

// Collection handlers hook (locations, beneficiaries, etc.)
export { useCollectionHandlers } from './useCollectionHandlers'
export type {
    CollectionItem,
    CollectionConfig,
    CollectionHandlersResult,
} from './useCollectionHandlers'

// Premium calculation hook (shared error handling)
export { usePremiumCalculation } from './usePremiumCalculation'

// Quote mode hook (edit/review/view permissions)
export { useQuoteMode, useIsReadOnly } from './useQuoteMode'
export type { QuoteMode, QuoteModePermissions } from './useQuoteMode'

// Default values initialization hook (defensive fill for async config loading)
export { useEnsureDefaults } from './useEnsureDefaults'

// Wizard load adapter (loads saved quotation/proposal data from server)
export { useWizardLoadAdapter } from './useWizardLoadAdapter'
