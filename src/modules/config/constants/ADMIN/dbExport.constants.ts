import type {
    ExportType,
    DBExportTab,
    IFilterField,
    IFullSchemaFilters,
    QuickPreset,
} from '@modules/config/types/ADMIN/dbExport.types'

// ─── Shared Filter Defaults ───────────────────────────────────────────────────

export const DEFAULT_FILTER_FIELD: IFilterField = {
    value: '',
    allowNull: false,
}

// ─── Data Changes Tab ─────────────────────────────────────────────────────────

export const DB_EXPORT_TYPES: { label: string; value: ExportType }[] = [
    { label: 'ALL', value: 'ALL' },
    { label: 'TABLE', value: 'TABLE' },
    { label: 'CHANGELOG', value: 'CHANGELOG' },
]

// ─── Page Tabs ────────────────────────────────────────────────────────────────

export const DB_EXPORT_TABS: { id: DBExportTab; label: string }[] = [
    { id: 'data-changes', label: 'Data Changes' },
    { id: 'full-schema', label: 'Full Schema Download' },
    { id: 'schema-changes', label: 'Schema Changes' },
    { id: 'deployment-log', label: 'Deployment Log' },
]

// ─── Full Schema Download Tab ─────────────────────────────────────────────────

export const DEFAULT_FULL_SCHEMA_FILTERS: IFullSchemaFilters = {
    regcode: { value: 'KIWI', allowNull: false },
    companyCode: DEFAULT_FILTER_FIELD,
    lob: DEFAULT_FILTER_FIELD,
    subLob: DEFAULT_FILTER_FIELD,
    transactionCode: DEFAULT_FILTER_FIELD,
    productId: DEFAULT_FILTER_FIELD,
    riderId: DEFAULT_FILTER_FIELD,
    proposalId: DEFAULT_FILTER_FIELD,
    module: DEFAULT_FILTER_FIELD,
    moduleFormCode: DEFAULT_FILTER_FIELD,
    stepCode: DEFAULT_FILTER_FIELD,
    calcStep: DEFAULT_FILTER_FIELD,
    data: '',
    schemaName: 'All',
    allTable: false,
    apiCode: DEFAULT_FILTER_FIELD,
    isSingleFile: true,
}

// ─── Schema Changes Tab ───────────────────────────────────────────────────────

export const SCHEMA_DESCRIPTIONS: Record<string, string> = {
    All: 'All available schemas',
    productconfig: 'Products, keywords, rate tables, formulas',
    commonconfig: 'LOB setup, transaction codes, global config',
    uiconfig: 'UI layout, component config, navigation',
    apiconfig: 'API endpoints, mappings, environments',
    buyselltransaction: 'Transactions, proposals, policy data',
    usermanagement: 'Users, roles, permissions',
}

export const QUICK_PRESETS: QuickPreset[] = [
    { label: 'Today', days: 0 },
    { label: '7 days', days: 7 },
    { label: '15 days', days: 15 },
    { label: '30 days', days: 30 },
    { label: '90 days', days: 90 },
]
