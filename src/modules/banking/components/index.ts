/**
 * Finance Components
 * Reusable components for financial operations across the application
 */

export { FinancialAccountActions } from './FinancialAccountActions'
export type {
    FinancialAccountActionsProps,
    FinancialAccountType,
} from './FinancialAccountActions'

// Shared Finance Badges
export {
    ExpiryBadge,
    CustomerTypeBadge,
    AccountTypeBadge,
    calculateDaysUntilExpiry,
    getFinanceStatus,
} from './FinanceBadges'
export type { AccountType } from './FinanceBadges'

// Shared Listing Components
export { RefreshingOverlay, ListingLoadingState } from './ListingComponents'

export { ReferenceCell } from './ReferenceCell'
export { ReferenceDetailsCard } from './ReferenceDetailsCard'

// Reference Details Block (shared for detail views)
export { ReferenceDetailsBlock } from './ReferenceDetailsBlock'
export type { ReferenceDetailsBlockProps } from './ReferenceDetailsBlock'

// Statement and Accounting Tabs
export { StatementTab } from './StatementTab'
export type { StatementTabProps } from './StatementTab'
export type { StatementEntry } from '@/types/financialInstruments.types'
export { AccountingEntriesTab } from './AccountingEntriesTab'

// Cash Deposit Receipts Tab
export { CashDepositReceiptsTab } from './CashDepositReceiptsTab'
export type { CashDepositReceiptsTabProps } from './CashDepositReceiptsTab'

// Mappings Tab
export { MappingsTab } from './MappingsTab'
export type { MappingEntry } from './MappingsTab'

// Blocks Manager
export { BlocksTable, BlockFormModal } from './BlocksManager'
export type {
    BlocksTableProps,
    BlockFilters,
    SortConfig,
} from './BlocksManager/types'

// Limits Manager
export { LimitsTable, LimitVisualization } from './LimitsManager'
export type {
    LimitsTableProps,
    LimitSortField,
    SortDirection,
    LimitFilters,
} from './LimitsManager'

// Limit Modal
export { LimitModal } from './LimitModal'
export type { LimitModalProps, LimitModalHandle } from './LimitModal'

// Utilise Amount Modal
export { UtiliseAmountModal } from './UtiliseAmountModal'

// Channel Details (Intermediary & RM)
export { ChannelDetailsSection } from './ChannelDetailsSection'

// Status Management Tab (unified across Receipt, CashDeposit, BankGuarantee, CreditLine)
export { StatusManagementTab } from './StatusManagementTab'
export type {
    StatusDetail,
    StatusDetailsMap,
    StatusTransitionMatrix,
    StatusCard,
} from './StatusManagementTab'

// Bank Details Section (shared for Payouts, Refunds)
export {
    BankDetailsSection,
    createEmptyBankDetail,
    toApiBankDetails,
    fromApiBankDetails,
} from './BankDetailsSection'
export type {
    BankDetailFormItem,
    BankDetailsApiFormat,
    PennyDropStatus,
} from './BankDetailsSection'

// RM Details Repeater (shared for CashDeposits, BankGuarantees, CreditLines)
export { RMDetailsRepeater } from './RMDetailsRepeater'
export type { RMDetail } from './RMDetailsRepeater'

// Close Account Modal (shared for BankGuarantees, CreditLines)
export { CloseAccountModal } from './CloseAccountModal'

// Service Requests Tab (shared for CreditLines, BankGuarantees, CashDeposits, Receipts)
export { ServiceRequestsTab } from './ServiceRequestsTab'
