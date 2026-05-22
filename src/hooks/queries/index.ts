/**
 * Query Hooks Index
 *
 * Centralized exports for all React Query hooks with caching.
 * These hooks provide:
 * - Automatic caching with configurable stale times
 * - Background refetching
 * - Cache invalidation helpers
 * - Prefetching for smooth pagination
 * - Type-safe filter parameters
 */

// ===== Applications =====
export { useApplicationsList } from './useApplicationsList'
export type { UseApplicationsListParams } from './useApplicationsList'

// ===== Products & LOBs =====
export { useLobSubLobMaster } from './useLobSubLobMaster'
export { useProductsList } from './useProductsList'

// ===== Workspace =====
export { useWorkspaceQuery } from './useWorkspaceQuery'

// ===== Financial Instruments =====
export { useReceiptsList, useReceiptDetail } from './useReceiptsList'
export type {
    UseReceiptsListParams,
    UseReceiptsListResult,
} from './useReceiptsList'

export {
    useCashDepositsList,
    useCashDepositDetail,
} from './useCashDepositsList'
export type {
    UseCashDepositsListParams,
    UseCashDepositsListResult,
} from './useCashDepositsList'

export {
    useBankGuaranteesList,
    useBankGuaranteeDetail,
} from './useBankGuaranteesList'
export type {
    UseBankGuaranteesListParams,
    UseBankGuaranteesListResult,
} from './useBankGuaranteesList'

export { useCreditLinesList, useCreditLineDetail } from './useCreditLinesList'
export type {
    UseCreditLinesListParams,
    UseCreditLinesListResult,
} from './useCreditLinesList'

export { useFinancialAccountOptions } from './useFinancialAccountOptions'
export type {
    UseFinancialAccountOptionsParams,
    UseFinancialAccountOptionsResult,
    AccountOption,
} from './useFinancialAccountOptions'

export {
    usePaymentBatchesList,
    usePaymentBatchDetail,
} from './usePaymentBatchesList'
export type {
    UsePaymentBatchesListParams,
    UsePaymentBatchesListResult,
} from './usePaymentBatchesList'

// ===== Stamp Duty =====
export { useStampDutyList } from './useStampDutyList'
export type {
    UseStampDutyListParams,
    UseStampDutyListResult,
} from './useStampDutyList'

// ===== Payouts =====
export { usePayoutsList, usePayoutDetail } from './usePayoutsList'
export type {
    UsePayoutsListParams,
    UsePayoutsListResult,
} from './usePayoutsList'

// ===== Service Requests =====
export {
    useServiceRequestsList,
    useServiceRequestDetail,
} from './useServiceRequestsList'
export type {
    UseServiceRequestsListParams,
    UseServiceRequestsListResult,
} from './useServiceRequestsList'

// ===== Workspace Hooks =====
export { usePayoutWorkspace } from './usePayoutWorkspace'
export type {
    UsePayoutWorkspaceParams,
    PayoutWorkspaceTab,
} from './usePayoutWorkspace'

export { useServiceRequestWorkspace } from './useServiceRequestWorkspace'
export type {
    UseServiceRequestWorkspaceParams,
    ServiceRequestWorkspaceTab,
} from './useServiceRequestWorkspace'

export {
    useEndorsementsList,
    useEndorsementDetail,
} from './useEndorsementsList'
export type {
    UseEndorsementsListParams,
    UseEndorsementsListResult,
} from './useEndorsementsList'

export { useEndorsementWorkspace } from './useEndorsementWorkspace'
export type {
    UseEndorsementWorkspaceParams,
    EndorsementWorkspaceTab,
} from './useEndorsementWorkspace'

export {
    useClaimsPool,
    useClaimsMyQueue,
    useClaimsWorkspace,
    useClaimDetail,
} from './useClaimsWorkspace'
export type {
    UseClaimsPoolParams,
    UseClaimsMyQueueParams,
    UseClaimsWorkspaceResult,
} from './useClaimsWorkspace'

// ===== Policies =====
export { usePoliciesList, usePolicyDetail } from './usePoliciesList'
export type {
    UsePoliciesListParams,
    UsePoliciesListResult,
} from './usePoliciesList'

// ===== Accounting Entries =====
export {
    useAccountingList,
    useAccountingDetail,
    accountingQueryKeys,
} from './useAccountingList'
export type {
    UseAccountingListParams,
    UseAccountingListResult,
} from './useAccountingList'

// ===== Accounting Config =====
export {
    useHouseBanks,
    useSaveHouseBank,
    useDeleteHouseBank,
    useTransactionMasters,
    useLedgers,
    useSaveLedger,
    useDeleteLedger,
    useAccountingGroups,
    useSaveAccountingGroup,
    useDeleteAccountingGroup,
    useTransactionMappings,
    useSaveTransactionMapping,
    useDeleteTransactionMapping,
    useRuleMasters,
    useSaveRuleMaster,
    useDeleteRuleMaster,
    useRuleEntries,
    useAllRuleEntries,
    useSaveRuleEntry,
    useDeleteRuleEntry,
    useScenarioDependencies,
    useSaveScenarioDependency,
    useDeleteScenarioDependency,
    useScenarioData,
    useSaveScenarioData,
    useDeleteScenarioData,
    useScenarioRuleMappings,
    useSaveScenarioRuleMapping,
    useDeleteScenarioRuleMapping,
    useAccountingConfigInvalidation,
} from './useAccountingConfig'

// ===== Master Keywords =====
export {
    useMasterKeywords,
    useMasterKeyword,
    useMasterKeywordOptions,
    useUpsertKeywordValues,
    useDeleteKeywordValues,
} from './useMasterKeywords'

// ===== Bank & IFSC =====
export { useIfscLookup, useBankNames } from './useIfscLookup'
export type { BankMaster } from './useIfscLookup'

// ===== Bank Master List =====
export { useBankMasterList } from './useBankMasterList'
export type {
    UseBankMasterListParams,
    UseBankMasterListResult,
} from './useBankMasterList'

export { usePennyDrop } from './usePennyDrop'
export type { PennyDropRequest, PennyDropResult } from './usePennyDrop'

export { useBankMaster } from './useBankMaster'
export type { BankMasterItem } from './useBankMaster'

// ===== User Master =====
export { useUserMasterSearch } from './useUserMasterSearch'
export type { UserMasterItem } from './useUserMasterSearch'

// ===== Customer Search =====
export { useCustomerSearch } from './useCustomerSearch'
export type { CustomerItem } from './useCustomerSearch'

// ===== Transaction Names =====
export { useTransactionNames } from './useTransactionNames'

// ===== Cache Utilities =====
export { queryKeys, CACHE_TIMES } from '@/lib/queryClient'

// Local hooks
export * from './useCurrencyOptions'
export * from './useCountryOptions'
