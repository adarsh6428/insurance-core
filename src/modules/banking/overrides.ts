/**
 * Banking Module - Client Override Exports
 *
 * This file exports components, types, and utilities that client apps
 * commonly need when overriding banking module functionality.
 *
 * Usage in client:
 * import { InlineSelectionField, SOURCE_TYPE_ICONS } from '@nvest-solutions/insurance-core/modules/banking/overrides';
 */

// Shared components for building override UIs
export { InlineSelectionField } from './components/shared'

// Shared source details section (overridable) - used by both Receipt and Payout
export type { SourceDetailsSectionProps } from './components/shared/SourceDetailsSection'
export { SOURCE_TYPE_ICONS } from './components/shared/SourceDetailsSection'

// Backward compat alias
export type { SourceDetailsSectionProps as SourceSectionProps } from './components/shared/SourceDetailsSection'
export {
    SOURCE_TYPE_CONFIG,
    SOURCE_TYPE_COLORS,
    getSourceTypeConfig,
    PAYER_TYPE_COLORS,
    getPayerTypeConfig,
} from './pages/Receipts/SaveReceipt/constants'

// Account holder section overrides (shared component)
export { AccountHolderWithDetailsSectionBase } from '@/components/shared/AccountHolderWithDetailsSection'
export type { AccountHolderWithDetailsSectionProps } from '@/components/shared/AccountHolderWithDetailsSection'

// Cash Deposit section overrides
export { IntermediarySectionBase } from './pages/CashDeposits/SaveCashDeposit/IntermediarySection'
export type { IntermediarySectionProps } from './pages/CashDeposits/SaveCashDeposit/IntermediarySection'

// Receipt section overrides
export { PayerSectionBase } from './pages/Receipts/SaveReceipt/PayerSection'
export type { PayerSectionProps } from './pages/Receipts/SaveReceipt/PayerSection'
export { CustomerDetailsSectionBase } from './pages/Receipts/SaveReceipt/CustomerDetailsSection'
export type { CustomerDetailsSectionProps } from './pages/Receipts/SaveReceipt/CustomerDetailsSection'

// Validation override utilities
export {
    setSourceValidation,
    setBankDetailsValidation,
    validateSourceFields,
    validateBankDetailsFields,
} from './pages/Receipts/SaveReceipt/validation'
export type {
    SourceValidationParams,
    BankDetailsValidationParams,
} from './pages/Receipts/SaveReceipt/validation'
