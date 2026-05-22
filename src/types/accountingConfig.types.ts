/**
 * Accounting Configuration Types
 * Based on ProductConfig database tables for accounting setup
 */

// ===== Comparer Types =====
// Matches backend StandardComparer enum

export type ComparerType =
    | 'EQ' // Equals (==)
    | 'LTEQ' // Less than or equal (<=)
    | 'GTEQ' // Greater than or equal (>=)
    | 'NOTEQ' // Not equals (!=)
    | 'GT' // Greater than (>)
    | 'LT' // Less than (<)
    | 'INTRV' // Interval (%)
    | 'BET' // Between
    | 'NOTBET' // Not Between
    | 'CONT' // Contains
    | 'NOTCONT' // Not Contains
    | 'IN' // In List (frontend addition)

// ===== Database Table Types =====

/**
 * housebankmaster - Defines house bank accounts for payments
 * Save DTO required: id (for update), housebankcode, accountnumber, paymentmethod, fromeffectivedate, status
 * Save DTO optional: bankdetails, branchcode, filterdataquery, toeffectivedate, metadata, companycode
 */
export interface HouseBankMaster {
    [key: string]: unknown
    id?: number // Required for update, omit for insert
    housebankcode: string
    accountnumber: string
    bankdetails?: string // JSON string with bank details
    paymentmethod: string // Payment method code
    branchcode?: string
    module?: string // RECEIPT, PAYOUT, etc.
    payoutsource?: string // Shown when module is PAYOUT
    filterdataquery?: string // JSON filter criteria
    fromeffectivedate: string // Date string (yyyy-MM-dd)
    toeffectivedate?: string // Date string (yyyy-MM-dd)
    status: string // ACTV, INAC
    metadata?: string
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * transactionmaster - Defines all transaction codes
 */
export interface TransactionMaster {
    id?: number
    transactioncode: string
    transactionname: string
    transactiondescription?: string
    transactiontype?: string
    regcode?: string
    companycode?: string
    isdeleted?: boolean
}

/**
 * ledgermaster - Defines all ledger codes and their names
 * Save DTO required: id (for update), ledgercode, ledgername, ledgertype, ledgershortcode, accountingledgercode, status
 * Save DTO optional: parentledgercode, ledgerselectioncriteria, metadata, companycode
 */
export interface LedgerMaster {
    [key: string]: unknown
    id?: number // Required for update, omit for insert
    ledgermasteruid?: string // Read-only, returned by API
    ledgercode: string
    ledgername: string
    parentledgercode?: string // Parent ledger for hierarchy
    ledgertype: 'ASST' | 'LBTY' | 'INCM' | 'EXPN'
    ledgershortcode: string // Short code for display
    accountingledgercode: string // Internal ledger reference code
    ledgerselectioncriteria?: string
    status: string // ACTV, INAC
    metadata?: string
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * accountinggroupmaster - Groups accounting scenarios by business function
 * Examples: RCPTC (Receipt Collection), RCPTM (Receipt Mapping), ISSUE (Policy Issuance)
 * Save DTO required: id (for update), accountinggroupcode, accountinggroupdescription
 * Save DTO optional: filtercondition, metadata, companycode
 */
export interface AccountingGroupMaster {
    [key: string]: unknown
    id?: number // Required for update, omit for insert
    accountinggroupmasteruid?: string // Read-only, returned by API
    accountinggroupcode: string
    accountinggroupdescription: string
    filtercondition?: string
    metadata?: string
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * accountinggrouptransactionmap - Maps transaction codes to accounting groups
 * Save DTO required: id (for update), accountinggroupcode, transactioncode
 * Save DTO optional: lob, sublob, metadata, companycode
 */
export interface AccountingGroupTransactionMap {
    [key: string]: unknown
    id?: number // Required for update, omit for insert
    accountinggrouptransactionmapuid?: string // Read-only, returned by API
    transactioncode: string
    accountinggroupcode: string
    lob?: string | null
    sublob?: string | null
    metadata?: string
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * accountingrulemaster - Defines accounting rule identifiers
 * Save DTO required: id (for update), accruleid, acccode, accrulename
 * Save DTO optional: metadata, companycode
 */
export interface AccountingRuleMaster {
    [key: string]: unknown
    id?: number // Required for update, omit for insert
    accountingrulemasteruid?: string // Read-only, returned by API
    accruleid: number
    acccode: string
    accrulename: string
    metadata?: string
    keywordconfig?: string // JSONB - repeater config, etc.
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * accountingrule - Defines the actual DR/CR entries for each rule
 * Save DTO required: id (for update), accruleid, acccode, ledgercode, ledgername, accountingtransactiontype, accountingkeyword, evalaccountingkeyword, sequence
 * Save DTO optional: coagroupcode, metadata, companycode
 */
export interface AccountingRule {
    id?: number // Required for update, omit for insert
    accountingruleuid?: string // Read-only, returned by API
    accruleid: number
    acccode: string
    ledgercode: string
    ledgername: string
    accountingtransactiontype: 'DR' | 'CR'
    accountingkeyword: string
    evalaccountingkeyword: boolean // Whether to evaluate the keyword as expression (required)
    sequence: number // Execution sequence for DR/CR entries within a rule
    coagroupcode?: string
    metadata?: string
    keywordconfig?: string // JSONB - repeater config, etc.
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * accountingscenariodependency - Defines filter columns for scenario lookup (JSONB-based)
 * Save DTO required: accountingscenariodependencyuid (for update), accountinggroupcode, keyword, columnname, colindex, filterorfetch, comparer, keywordtype
 * Save DTO optional: datatype, ismandatory, isnullable, prioritysequence, priorityscore, inputorcustom, metadata, companycode
 */
export interface AccountingScenarioDependency {
    [key: string]: unknown
    id?: number // Read-only, returned by API
    accountingscenariodependencyuid?: string // Required for update (Guid), omit for insert
    accountinggroupcode: string
    keyword: string
    columnname: string
    colindex: number
    filterorfetch: 'FILTER' | 'FETCH'
    datatype?: string
    comparer: ComparerType
    ismandatory?: boolean
    isnullable?: boolean
    prioritysequence?: number
    priorityscore?: number
    keywordtype: string
    inputorcustom?: string
    metadata?: string
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * accountingscenariodata - Contains JSONB scenario data for matching
 * scenariodata format: serialized JSON string "[["value_col0", "value_col1", "value_col2"]]"
 * Backend parses this string, jsonsizeinkb is calculated internally
 * Save DTO required: accountingscenariodatauid (for update), accountinggroupcode, accountingscenariocode, scenariodata
 * Save DTO optional: issplit, metadata, companycode
 */
export interface AccountingScenarioData {
    [key: string]: unknown
    id?: number // Read-only, returned by API
    accountingscenariodatauid?: string // Required for update (Guid), omit for insert
    accountinggroupcode: string
    accountingscenariocode: string
    scenariodescription?: string // Frontend-only field for display
    scenariodata: string // Serialized JSON string (backend calculates jsonsizeinkb internally)
    jsonsizeinkb?: number // Read-only, returned by API
    issplit?: boolean
    metadata?: string
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

/**
 * accountingscenariorulemap - Links scenarios to accounting rules
 * Save DTO required: id (for update), accountinggroupcode, accountingscenariocode, accruleid, execsequence
 * Save DTO optional: metadata, companycode
 */
export interface AccountingScenarioRuleMap {
    [key: string]: unknown
    id?: number // Required for update, omit for insert
    accountingscenariorulesmapuid?: string // Read-only, returned by API
    accountinggroupcode: string
    accountingscenariocode: string
    accruleid: number
    execsequence: number
    metadata?: string
    regcode?: string // Injected by backend
    companycode?: string
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
    isdeleted?: boolean
}

// ===== Form Data Types =====

/**
 * Combined form data for the Accounting Setup Wizard
 */
export interface AccountingSetupFormData {
    // Step data
    housebanks: HouseBankMaster[]
    ledgers: LedgerMaster[]
    accountingGroups: AccountingGroupMaster[]
    transactionMappings: AccountingGroupTransactionMap[]
    ruleMasters: AccountingRuleMaster[]
    ruleEntries: AccountingRule[]
    scenarioDependencies: AccountingScenarioDependency[]
    scenarioData: AccountingScenarioData[]
    scenarioRuleMappings: AccountingScenarioRuleMap[]

    // UI state
    selectedGroupCode?: string
    selectedRuleCode?: string
    selectedScenarioCode?: string
}

/**
 * Initial form data for new wizard session
 */
export const initialAccountingSetupFormData: AccountingSetupFormData = {
    housebanks: [],
    ledgers: [],
    accountingGroups: [],
    transactionMappings: [],
    ruleMasters: [],
    ruleEntries: [],
    scenarioDependencies: [],
    scenarioData: [],
    scenarioRuleMappings: [],
}

// ===== API Response Types =====

export interface AccountingConfigResponse<T> {
    statusCode: number
    statusMsg: string
    data?: T[]
    response?: T[]
}

// ===== Step Props Type =====

export interface AccountingStepProps {
    formData: AccountingSetupFormData
    updateFormData: (updates: Partial<AccountingSetupFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

// ===== Ledger Types =====

export type LedgerType = 'ASST' | 'LBTY' | 'INCM' | 'EXPN'

export const LEDGER_TYPES: { value: LedgerType; label: string }[] = [
    { value: 'ASST', label: 'Asset' },
    { value: 'LBTY', label: 'Liability' },
    { value: 'INCM', label: 'Income' },
    { value: 'EXPN', label: 'Expense' },
]

// ===== Comparer Types List =====

export const COMPARER_TYPES: {
    value: ComparerType
    label: string
    operator?: string
}[] = [
    { value: 'EQ', label: 'Equals', operator: '==' },
    { value: 'NOTEQ', label: 'Not Equals', operator: '!=' },
    { value: 'GT', label: 'Greater Than', operator: '>' },
    { value: 'LT', label: 'Less Than', operator: '<' },
    { value: 'GTEQ', label: 'Greater or Equal', operator: '>=' },
    { value: 'LTEQ', label: 'Less or Equal', operator: '<=' },
    { value: 'IN', label: 'In List', operator: 'IN' },
    { value: 'CONT', label: 'Contains', operator: 'LIKE' },
    { value: 'NOTCONT', label: 'Not Contains', operator: 'NOT LIKE' },
    { value: 'BET', label: 'Between', operator: 'BETWEEN' },
    { value: 'NOTBET', label: 'Not Between', operator: 'NOT BETWEEN' },
    { value: 'INTRV', label: 'Interval', operator: '%' },
]

// ===== Transaction Type =====

export type TransactionEntryType = 'DR' | 'CR'

export const TRANSACTION_ENTRY_TYPES: {
    value: TransactionEntryType
    label: string
}[] = [
    { value: 'DR', label: 'Debit' },
    { value: 'CR', label: 'Credit' },
]
