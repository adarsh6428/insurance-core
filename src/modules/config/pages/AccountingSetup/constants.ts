/**
 * Accounting Config Constants
 */

// Tab types for the config panel
export type ConfigTab =
    | 'housebanks'
    | 'ledgers'
    | 'transactions'
    | 'dependencies'
    | 'scenarios'
    | 'rules'
    | 'rule-master'

// Common filter keywords for dependencies
export const COMMON_KEYWORDS = [
    { keyword: 'PAYMENTMETHOD', description: 'Payment method code' },
    { keyword: 'RECEIPTSTATUS', description: 'Receipt status' },
    { keyword: 'HASMAPPING', description: 'Has proposal mapping (Y/N)' },
    { keyword: 'OLDSTATUS', description: 'Previous status' },
    { keyword: 'PURPOSE', description: 'Transaction purpose' },
]

// Filter/Fetch types for dependencies
export const FILTER_OR_FETCH_TYPES = [
    { value: 'FILTER', label: 'Filter (WHERE clause)' },
    { value: 'FETCH', label: 'Fetch (SELECT result)' },
] as const

// Data types for dependencies (matches KEYWORDTYPE in database)
export const DATA_TYPES = [
    { value: 'String', label: 'String' },
    { value: 'Integer', label: 'Integer' },
    { value: 'Decimal', label: 'Decimal' },
    { value: 'Boolean', label: 'Boolean' },
    { value: 'Date', label: 'Date' },
    { value: 'DOB', label: 'Date of Birth' },
] as const

// Input or Custom types for dependencies
export const INPUT_OR_CUSTOM_TYPES = [
    { value: 'INPUT', label: 'Input (from transaction)' },
    { value: 'CUSTOM', label: 'Custom (calculated)' },
] as const
