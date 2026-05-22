/**
 * Shared Components
 * Reusable components used across multiple features
 */

// Payment components
export * from './Payment'

// Instrument selection with inline details
export { InstrumentWithDetailsSection } from './InstrumentWithDetailsSection'
export type {
    InstrumentFormData,
    InstrumentFormErrors,
} from './InstrumentWithDetailsSection'

// Account holder selection with inline details (for SaveCashDeposit)
export {
    AccountHolderWithDetailsSection,
    AccountHolderWithDetailsSectionBase,
} from './AccountHolderWithDetailsSection'
export type {
    AccountHolderFormData,
    AccountHolderFormErrors,
    AccountHolderWithDetailsSectionProps,
    AccountHolderWithDetailsSectionProps,
    AccountTypeOption,
} from './AccountHolderWithDetailsSection'
