import { moduleNavConfigs } from '@/config/navigation'

/** Route segment to translation key mapping */
export const ROUTE_TRANSLATION_MAP: Record<string, string> = {
    // Modules
    product: 'breadcrumb.modules.product',
    banking: 'breadcrumb.modules.banking',
    reinsurance: 'breadcrumb.modules.reinsurance',
    knowledgehub: 'breadcrumb.modules.knowledgehub',
    config: 'breadcrumb.modules.config',
    // Common pages
    dashboard: 'breadcrumb.pages.dashboard',
    settings: 'breadcrumb.pages.settings',
    workspace: 'breadcrumb.pages.workspace',
    help: 'breadcrumb.pages.help',
    // Product module
    applications: 'breadcrumb.pages.applications',
    application: 'breadcrumb.pages.applicationDetails',
    policies: 'breadcrumb.pages.policies',
    products: 'breadcrumb.pages.products',
    customers: 'breadcrumb.pages.customers',
    quote: 'breadcrumb.pages.quote',
    claims: 'breadcrumb.pages.claims',
    'service-requests': 'breadcrumb.pages.serviceRequests',
    // Banking module
    receipts: 'breadcrumb.pages.receipts',
    'cash-deposits': 'breadcrumb.pages.cashDeposits',
    'bank-guarantees': 'breadcrumb.pages.bankGuarantees',
    'credit-lines': 'breadcrumb.pages.creditLines',
    payouts: 'breadcrumb.pages.payouts',
    'payment-batch': 'breadcrumb.pages.paymentBatch',
    refunds: 'breadcrumb.pages.refunds',
    'stamp-duty': 'breadcrumb.pages.stampDuty',
    ledger: 'breadcrumb.pages.generalLedger',
    transactions: 'breadcrumb.pages.transactions',
    'accounting-setup': 'breadcrumb.pages.accountingSetup',
    // Reinsurance module
    masters: 'breadcrumb.pages.masters',
    treaties: 'breadcrumb.pages.treaties',
    programs: 'breadcrumb.pages.programs',
    facultative: 'breadcrumb.pages.facultative',
    retrocessions: 'breadcrumb.pages.retrocessions',
    cessions: 'breadcrumb.pages.cessions',
    accounting: 'breadcrumb.pages.accounting',
    performance: 'breadcrumb.pages.performance',
    reports: 'breadcrumb.pages.reports',
    // KnowledgeHub module
    units: 'breadcrumb.pages.knowledgeUnits',
    categories: 'breadcrumb.pages.categories',
    upload: 'breadcrumb.pages.upload',
    search: 'breadcrumb.pages.search',
    chat: 'breadcrumb.pages.chat',
    'content-studio': 'breadcrumb.pages.contentStudio',
    analytics: 'breadcrumb.pages.analytics',
    admin: 'breadcrumb.pages.admin',
    metrics: 'breadcrumb.pages.metrics',
    processing: 'breadcrumb.pages.processing',
    transcriptions: 'breadcrumb.pages.transcriptions',
    // Config module
    keywords: 'breadcrumb.pages.keywordManager',
    'api-config': 'breadcrumb.pages.apiConfig',
    'api-config/:apiName': 'breadcrumb.pages.apiMapping',
    attributes: 'breadcrumb.pages.partnerDetails',
    // Actions
    new: 'breadcrumb.actions.new',
    edit: 'breadcrumb.actions.edit',
    view: 'breadcrumb.actions.view',
    create: 'breadcrumb.actions.create',
    details: 'breadcrumb.actions.details',
} as const

/** Fallback labels when translation is missing */
export const FALLBACK_LABELS: Record<string, string> = {
    product: 'Product',
    banking: 'Banking',
    reinsurance: 'Reinsurance',
    knowledgehub: 'Knowledge Hub',
    config: 'Configuration',
    dashboard: 'Dashboard',
    settings: 'Settings',
    workspace: 'Workspace',
    help: 'Help',
    applications: 'Applications',
    application: 'Application Details',
    policies: 'Policies',
    products: 'Products',
    customers: 'Customers',
    quote: 'Quote',
    claims: 'Claims',
    'service-requests': 'Service Requests',
    receipts: 'Receipts',
    'cash-deposits': 'Cash Deposits',
    'bank-guarantees': 'Bank Guarantees',
    'credit-lines': 'Credit Lines',
    payouts: 'Payouts',
    'payment-batch': 'Payment Batch',
    refunds: 'Refunds',
    'stamp-duty': 'Stamp Duty',
    ledger: 'General Ledger',
    transactions: 'Transactions',
    'accounting-setup': 'Accounting Setup',
    masters: 'Masters',
    'ri-coverage-group': 'Coverage Group',
    mapping: 'Mapping',
    treaties: 'Treaties',
    programs: 'Programs',
    facultative: 'Facultative',
    retrocessions: 'Retrocessions',
    cessions: 'Cessions',
    accounting: 'Accounting',
    performance: 'Performance',
    reports: 'Reports',
    units: 'Knowledge Units',
    categories: 'Categories',
    upload: 'Upload',
    search: 'Search',
    chat: 'Chat',
    'content-studio': 'Content Studio',
    analytics: 'Analytics',
    admin: 'Admin',
    metrics: 'Metrics',
    processing: 'Processing',
    transcriptions: 'Transcriptions',
    keywords: 'Keyword Manager',
    'api-config': 'API Configuration',
    'api-mapping': 'API Mapping',
    new: 'New',
    edit: 'Edit',
    view: 'View',
    create: 'Create',
    details: 'Details',
    addcession: 'Add',
    cessionconfig: 'Cessions',
}

/**
 * Check if a path segment is an encrypted/dynamic ID.
 * These are typically base64-encoded strings > 20 chars.
 */
export const isEncryptedId = (segment: string): boolean => {
    return segment.length > 20 && /^[A-Za-z0-9+/=_-]+$/.test(segment)
}

/** Convert kebab-case to Title Case */
export const toTitleCase = (str: string): string => {
    return str
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
}

/** Build a flat map of full path -> translationKey from all module nav configs */
export function buildNavPathMap(): Map<string, string> {
    const map = new Map<string, string>()
    for (const groups of Object.values(moduleNavConfigs)) {
        for (const group of groups) {
            for (const item of group.items) {
                map.set(item.path, item.translationKey)
            }
        }
    }
    return map
}
