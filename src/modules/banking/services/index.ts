// Banking module services barrel export
// Note: receiptService is the primary source for receipt-related functions.
// financialInstrumentsService and stampDutyService also define StatementDateFilter
// (each scoped to their own domain), so they are exported selectively here.

export * from './accountingConfigService'
export * from './accountsService'
export * from './bankMasterService'
export * from './blockService'
export * from './limitService'
export * from './paymentBatchService'
export * from './payoutService'
export * from './serviceRequestService'

// receiptService is the primary source — export everything
export * from './receiptService'

// stampDutyService — export everything except StatementDateFilter (conflicts with receiptService)
export {
    StampDutyStatementEntryRaw,
    StampDutyStatementEntry,
    mapStampDutyStatement,
    StampDutyRecord,
    StampDutyFilterParams,
    StampDutyInfoRequired,
    getAllStampDuty,
    getStampDutyById,
    getStampDutyStatement,
    calculateStampDutyStatus,
    getStampDutyStatusLabel,
    getStampDutyStatusColor,
} from './stampDutyService'

// financialInstrumentsService — export only non-receipt parts
// (getAllReceipts, getReceiptById, mapReceiptToReferences, StatementDateFilter,
//  getReceiptStatusLabel, getReceiptStatusColor, getPayerTypeLabel conflict with receiptService)
export {
    type StatementEntry,
    type StatementResponse,
    getAllCashDeposits,
    getCashDepositById,
    saveCashDeposit,
    updateCashDeposit,
    updateCashDepositStatus,
    getAllBankGuarantees,
    getBankGuaranteeById,
    saveBankGuarantee,
    updateBankGuaranteeStatus,
    getAllCreditLines,
    getCreditLineById,
    saveCreditLine,
    updateCreditLineStatus,
    getCashDepositStatement,
    getBankGuaranteeStatement,
    getCreditLineStatement,
    getInstrumentStatusLabel,
    getInstrumentStatusColor,
    getAccountTypeLabel,
    getPaymentInstrumentLabel,
} from './financialInstrumentsService'
