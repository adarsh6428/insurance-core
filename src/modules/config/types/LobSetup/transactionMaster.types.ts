import type { useNavigate } from 'react-router-dom'

import type { SelectedConfig } from '@/store/authStore'

import {
    TransactionRowProps,
    SubItemProps,
    FinancialTypeSectionProps,
} from './ui.types'

/**
 * Detailed representation of a transaction master record within the insurance configuration.
 */
export interface TransactionMaster {
    rownum: number
    id: number
    lob: string | null
    sublob: string | null
    transactioncode: string
    transactionname: string
    transactiontypecode: string
    status: string
    accountingimpact: string
    valuesource: string
    executiontype: string
    communicationapplicability: string
    receiptcheck: string
    payoutimpact: string
    indirecttaxapplicability: string
    commissionimpact: string
    tdsapplicability: string
    statusimpact: string
    wfconfig: string
    regcode: string
    metadata: string | null
    financialtype: string
    uwconfig: string
}

/**
 * Parameters required for fetching database masters for transactions.
 */
export interface GetDatabaseMastersParams {
    databasename: string
    tablename: string
    conditions?: string
    companycode: string
    appcode: string
}

/**
 * Parameters required for fetching master keyword values such as transaction financial types.
 */
export interface GetMasterKeywordValuesParams {
    companycode: string
    lob: string | null
    keywordnames: string[]
    appcode: string
}

/** Parameter required for the passing params to the SetUpCard function used in the TransactionMaster.tsx file
 * to setup the first two cards in the transaction page.
 */
export interface SetUpCardParams {
    title: string
    icon: React.ElementType
    actionLabel: string
    onClick: () => void
}

export interface InternalTransactionRowProps extends TransactionRowProps {
    isOpen: boolean
    onToggle: () => void
}

export interface TransactionMasterConfigParams {
    t: (
        key: string,
        defaultValue?: string,
        options?: Record<string, string | number>
    ) => string
    navigate: ReturnType<typeof useNavigate>
    selectedConfig: SelectedConfig
    setSelectedConfig: (config: SelectedConfig) => void
}

export interface TransactionRowPropsExtended extends InternalTransactionRowProps {
    getSubItems: (transaction: TransactionMaster) => SubItemProps[]
}

export interface FinancialTypeSectionPropsExtended extends FinancialTypeSectionProps {
    getSubItems: (transaction: TransactionMaster) => SubItemProps[]
}

/**
 * Interface for a single item in the product transaction mapping list.
 */
export interface SaveProductTransactionItem {
    productid: number | null
    transactioncode: string
    status: string
    LOB: string | null
    sublob: string | null
    companycode: string
    regcode: string
    addedby: string
}

/**
 * Payload structure for saving product transaction mappings.
 */
export interface SaveProductTransactionPayload {
    producttransactionmap: SaveProductTransactionItem[]
    companycode: string
    appcode: string
}

/**
 * Interface for the response from saving product transaction mappings.
 */
export interface SaveProductTransactionResponse {
    status: string
    message?: string
}
