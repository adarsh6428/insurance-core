/**
 * Reinsurance API Constants
 *
 * Note: For now, these are mock endpoints. When backend is ready,
 * these will be updated to actual API endpoints.
 */

const RI_BASE = '/api/reinsurance'

export const RI_API_ENDPOINTS = {
    // Masters
    MASTERS: {
        // Countries
        COUNTRIES: {
            LIST: `${RI_BASE}/masters/countries`,
            GET: `${RI_BASE}/masters/countries/:id`,
            CREATE: `${RI_BASE}/masters/countries`,
            UPDATE: `${RI_BASE}/masters/countries/:id`,
            DELETE: `${RI_BASE}/masters/countries/:id`,
            LOOKUP: `${RI_BASE}/masters/countries/lookup`,
        },
        // Currencies
        CURRENCIES: {
            LIST: `${RI_BASE}/masters/currencies`,
            GET: `${RI_BASE}/masters/currencies/:id`,
            CREATE: `${RI_BASE}/masters/currencies`,
            UPDATE: `${RI_BASE}/masters/currencies/:id`,
            DELETE: `${RI_BASE}/masters/currencies/:id`,
            LOOKUP: `${RI_BASE}/masters/currencies/lookup`,
        },
        // Reinsurers
        REINSURERS: {
            LIST: `${RI_BASE}/masters/reinsurers`,
            GET: `${RI_BASE}/masters/reinsurers/:id`,
            CREATE: `${RI_BASE}/masters/reinsurers`,
            UPDATE: `${RI_BASE}/masters/reinsurers/:id`,
            DELETE: `${RI_BASE}/masters/reinsurers/:id`,
            LOOKUP: `${RI_BASE}/masters/reinsurers/lookup`,
        },
        // Brokers
        BROKERS: {
            LIST: `${RI_BASE}/masters/brokers`,
            GET: `${RI_BASE}/masters/brokers/:id`,
            CREATE: `${RI_BASE}/masters/brokers`,
            UPDATE: `${RI_BASE}/masters/brokers/:id`,
            DELETE: `${RI_BASE}/masters/brokers/:id`,
            LOOKUP: `${RI_BASE}/masters/brokers/lookup`,
        },
        // Rating Authorities
        RATING_AUTHORITIES: {
            LIST: `${RI_BASE}/masters/rating-authorities`,
            GET: `${RI_BASE}/masters/rating-authorities/:id`,
            CREATE: `${RI_BASE}/masters/rating-authorities`,
            UPDATE: `${RI_BASE}/masters/rating-authorities/:id`,
            DELETE: `${RI_BASE}/masters/rating-authorities/:id`,
            LOOKUP: `${RI_BASE}/masters/rating-authorities/lookup`,
        },
        // Reinsurer Ratings
        REINSURER_RATINGS: {
            LIST: `${RI_BASE}/masters/reinsurer-ratings`,
            GET: `${RI_BASE}/masters/reinsurer-ratings/:id`,
            CREATE: `${RI_BASE}/masters/reinsurer-ratings`,
            UPDATE: `${RI_BASE}/masters/reinsurer-ratings/:id`,
            DELETE: `${RI_BASE}/masters/reinsurer-ratings/:id`,
        },
        // Periods
        PERIODS: {
            LIST: `${RI_BASE}/masters/periods`,
            GET: `${RI_BASE}/masters/periods/:id`,
            CREATE: `${RI_BASE}/masters/periods`,
            UPDATE: `${RI_BASE}/masters/periods/:id`,
            DELETE: `${RI_BASE}/masters/periods/:id`,
            LOOKUP: `${RI_BASE}/masters/periods/lookup`,
            CURRENT: `${RI_BASE}/masters/periods/current`,
        },
    },

    // Product Grouping
    PRODUCTS: {
        // LOB
        LOB: {
            LIST: `${RI_BASE}/products/lob`,
            GET: `${RI_BASE}/products/lob/:id`,
            LOOKUP: `${RI_BASE}/products/lob/lookup`,
        },
        // Departments
        DEPARTMENTS: {
            LIST: `${RI_BASE}/products/departments`,
            GET: `${RI_BASE}/products/departments/:id`,
            BY_LOB: `${RI_BASE}/products/departments/by-lob/:lobId`,
            LOOKUP: `${RI_BASE}/products/departments/lookup`,
        },
        // Products
        PRODUCTS: {
            LIST: `${RI_BASE}/products/products`,
            GET: `${RI_BASE}/products/products/:id`,
            BY_DEPARTMENT: `${RI_BASE}/products/products/by-department/:departmentId`,
            LOOKUP: `${RI_BASE}/products/products/lookup`,
        },
        // Proportional RI Groups
        PROPORTIONAL_GROUPS: {
            LIST: `${RI_BASE}/products/proportional-groups`,
            GET: `${RI_BASE}/products/proportional-groups/:id`,
            CREATE: `${RI_BASE}/products/proportional-groups`,
            UPDATE: `${RI_BASE}/products/proportional-groups/:id`,
            DELETE: `${RI_BASE}/products/proportional-groups/:id`,
            LOOKUP: `${RI_BASE}/products/proportional-groups/lookup`,
        },
        // Non-Proportional RI Groups
        NON_PROPORTIONAL_GROUPS: {
            LIST: `${RI_BASE}/products/non-proportional-groups`,
            GET: `${RI_BASE}/products/non-proportional-groups/:id`,
            CREATE: `${RI_BASE}/products/non-proportional-groups`,
            UPDATE: `${RI_BASE}/products/non-proportional-groups/:id`,
            DELETE: `${RI_BASE}/products/non-proportional-groups/:id`,
            LOOKUP: `${RI_BASE}/products/non-proportional-groups/lookup`,
        },
        // Grading
        GRADING: {
            LIST: `${RI_BASE}/products/grading`,
            GET: `${RI_BASE}/products/grading/:id`,
            CREATE: `${RI_BASE}/products/grading`,
            UPDATE: `${RI_BASE}/products/grading/:id`,
            DELETE: `${RI_BASE}/products/grading/:id`,
        },
        // PML Configuration
        PML_CONFIG: {
            LIST: `${RI_BASE}/products/pml-config`,
            GET: `${RI_BASE}/products/pml-config/:id`,
            CREATE: `${RI_BASE}/products/pml-config`,
            UPDATE: `${RI_BASE}/products/pml-config/:id`,
            DELETE: `${RI_BASE}/products/pml-config/:id`,
        },
        // RI Limits
        RI_LIMITS: {
            LIST: `${RI_BASE}/products/ri-limits`,
            GET: `${RI_BASE}/products/ri-limits/:id`,
            CREATE: `${RI_BASE}/products/ri-limits`,
            UPDATE: `${RI_BASE}/products/ri-limits/:id`,
            DELETE: `${RI_BASE}/products/ri-limits/:id`,
        },
        // PI/GNPI
        PI_GNPI: {
            LIST: `${RI_BASE}/products/pi-gnpi`,
            GET: `${RI_BASE}/products/pi-gnpi/:id`,
            CREATE: `${RI_BASE}/products/pi-gnpi`,
            UPDATE: `${RI_BASE}/products/pi-gnpi/:id`,
            DELETE: `${RI_BASE}/products/pi-gnpi/:id`,
        },
    },

    // Treaties & Programs
    ARRANGEMENTS: {
        // Treaties
        TREATIES: {
            LIST: `${RI_BASE}/arrangements/treaties`,
            GET: `${RI_BASE}/arrangements/treaties/:id`,
            CREATE: `${RI_BASE}/arrangements/treaties`,
            UPDATE: `${RI_BASE}/arrangements/treaties/:id`,
            DELETE: `${RI_BASE}/arrangements/treaties/:id`,
            LOOKUP: `${RI_BASE}/arrangements/treaties/lookup`,
            SUBMIT: `${RI_BASE}/arrangements/treaties/:id/submit`,
            APPROVE: `${RI_BASE}/arrangements/treaties/:id/approve`,
            REJECT: `${RI_BASE}/arrangements/treaties/:id/reject`,
            CONFIRM: `${RI_BASE}/arrangements/treaties/:id/confirm`,
        },
        // Programs
        PROGRAMS: {
            LIST: `${RI_BASE}/arrangements/programs`,
            GET: `${RI_BASE}/arrangements/programs/:id`,
            CREATE: `${RI_BASE}/arrangements/programs`,
            UPDATE: `${RI_BASE}/arrangements/programs/:id`,
            DELETE: `${RI_BASE}/arrangements/programs/:id`,
            SUBMIT: `${RI_BASE}/arrangements/programs/:id/submit`,
            APPROVE: `${RI_BASE}/arrangements/programs/:id/approve`,
            REJECT: `${RI_BASE}/arrangements/programs/:id/reject`,
            CONFIRM: `${RI_BASE}/arrangements/programs/:id/confirm`,
        },
        // Opening Balances
        OPENING_BALANCES: {
            LIST: `${RI_BASE}/arrangements/opening-balances`,
            GET: `${RI_BASE}/arrangements/opening-balances/:id`,
            CREATE: `${RI_BASE}/arrangements/opening-balances`,
            UPDATE: `${RI_BASE}/arrangements/opening-balances/:id`,
            DELETE: `${RI_BASE}/arrangements/opening-balances/:id`,
        },
        // Facultative
        FACULTATIVE: {
            LIST: `${RI_BASE}/arrangements/facultative`,
            GET: `${RI_BASE}/arrangements/facultative/:id`,
            CREATE: `${RI_BASE}/arrangements/facultative`,
            UPDATE: `${RI_BASE}/arrangements/facultative/:id`,
            DELETE: `${RI_BASE}/arrangements/facultative/:id`,
        },
        // Retrocession
        RETROCESSION: {
            LIST: `${RI_BASE}/arrangements/retrocession`,
            GET: `${RI_BASE}/arrangements/retrocession/:id`,
            CREATE: `${RI_BASE}/arrangements/retrocession`,
            UPDATE: `${RI_BASE}/arrangements/retrocession/:id`,
            DELETE: `${RI_BASE}/arrangements/retrocession/:id`,
        },
        // Treaty Timetable
        TIMETABLE: {
            LIST: `${RI_BASE}/arrangements/timetable`,
            GET: `${RI_BASE}/arrangements/timetable/:id`,
            CREATE: `${RI_BASE}/arrangements/timetable`,
            UPDATE: `${RI_BASE}/arrangements/timetable/:id`,
        },
    },

    // Claims
    CLAIMS: {
        // Claims — actual backend routes (POST reinsurance/api/<Action>)
        CLAIMS: {
            SAVE: `/reinsurance/api/SaveClaim`,
            GET_DETAILS: `/reinsurance/api/GetClaimDetails`,
            APPROVE: `/reinsurance/api/ApproveClaim`,
            UNDO_REGISTRATION: `/reinsurance/api/UndoClaimRegistration`,
            UNDO_APPROVAL: `/reinsurance/api/UndoClaimApproval`,
            UPDATE_STATUS: `/reinsurance/api/UpdateClaimStatus`,
        },
        // Catastrophic Events
        CAT_EVENTS: {
            LIST: `${RI_BASE}/claims/cat-events`,
            GET: `${RI_BASE}/claims/cat-events/:id`,
            CREATE: `${RI_BASE}/claims/cat-events`,
            UPDATE: `${RI_BASE}/claims/cat-events/:id`,
            ADD_CLAIM: `${RI_BASE}/claims/cat-events/:id/add-claim`,
        },
        // Risk XL Recovery
        RISK_XL: {
            LIST: `${RI_BASE}/claims/risk-xl`,
            GET: `${RI_BASE}/claims/risk-xl/:id`,
            CALCULATE: `${RI_BASE}/claims/risk-xl/calculate`,
            CONFIRM: `${RI_BASE}/claims/risk-xl/:id/confirm`,
        },
        // Stop Loss XL
        STOP_LOSS: {
            LIST: `${RI_BASE}/claims/stop-loss`,
            GET: `${RI_BASE}/claims/stop-loss/:id`,
            CALCULATE: `${RI_BASE}/claims/stop-loss/calculate`,
            CONFIRM: `${RI_BASE}/claims/stop-loss/:id/confirm`,
        },
        // PLA
        PLA: {
            LIST: `${RI_BASE}/claims/pla`,
            GET: `${RI_BASE}/claims/pla/:id`,
            CREATE: `${RI_BASE}/claims/pla`,
            UPDATE: `${RI_BASE}/claims/pla/:id`,
            SEND: `${RI_BASE}/claims/pla/:id/send`,
        },
        // CLA
        CLA: {
            LIST: `${RI_BASE}/claims/cla`,
            GET: `${RI_BASE}/claims/cla/:id`,
            CREATE: `${RI_BASE}/claims/cla`,
            UPDATE: `${RI_BASE}/claims/cla/:id`,
            SEND: `${RI_BASE}/claims/cla/:id/send`,
        },
    },

    // Accounting
    ACCOUNTING: {
        // Proportional Accounting
        PROPORTIONAL: {
            LIST: `${RI_BASE}/accounting/proportional`,
            GET: `${RI_BASE}/accounting/proportional/:id`,
            PROCESS: `${RI_BASE}/accounting/proportional/process`,
            APPROPRIATE: `${RI_BASE}/accounting/proportional/:id/appropriate`,
        },
        // Non-Proportional Accounting
        NON_PROPORTIONAL: {
            LIST: `${RI_BASE}/accounting/non-proportional`,
            GET: `${RI_BASE}/accounting/non-proportional/:id`,
            PROCESS: `${RI_BASE}/accounting/non-proportional/process`,
            APPROPRIATE: `${RI_BASE}/accounting/non-proportional/:id/appropriate`,
        },
        // Settlements
        SETTLEMENTS: {
            LIST: `${RI_BASE}/accounting/settlements`,
            GET: `${RI_BASE}/accounting/settlements/:id`,
            CREATE: `${RI_BASE}/accounting/settlements`,
            UPDATE: `${RI_BASE}/accounting/settlements/:id`,
            COMPLETE: `${RI_BASE}/accounting/settlements/:id/complete`,
        },
        // GL Entries
        GL_ENTRIES: {
            LIST: `${RI_BASE}/accounting/gl-entries`,
            GET: `${RI_BASE}/accounting/gl-entries/:id`,
            CREATE: `${RI_BASE}/accounting/gl-entries`,
            POST: `${RI_BASE}/accounting/gl-entries/:id/post`,
            REVERSE: `${RI_BASE}/accounting/gl-entries/:id/reverse`,
        },
        // Portfolio Transfer
        PORTFOLIO_TRANSFER: {
            LIST: `${RI_BASE}/accounting/portfolio-transfer`,
            GET: `${RI_BASE}/accounting/portfolio-transfer/:id`,
            CREATE: `${RI_BASE}/accounting/portfolio-transfer`,
            UPDATE: `${RI_BASE}/accounting/portfolio-transfer/:id`,
            COMPLETE: `${RI_BASE}/accounting/portfolio-transfer/:id/complete`,
        },
        // MDP Booking
        MDP: {
            LIST: `${RI_BASE}/accounting/mdp`,
            GET: `${RI_BASE}/accounting/mdp/:id`,
            BOOK: `${RI_BASE}/accounting/mdp/:id/book`,
            PAY: `${RI_BASE}/accounting/mdp/:id/pay`,
        },
        // Profit Commission
        PROFIT_COMMISSION: {
            LIST: `${RI_BASE}/accounting/profit-commission`,
            GET: `${RI_BASE}/accounting/profit-commission/:id`,
            CALCULATE: `${RI_BASE}/accounting/profit-commission/calculate`,
            CONFIRM: `${RI_BASE}/accounting/profit-commission/:id/confirm`,
        },
        // Sliding Scale Commission
        SLIDING_COMMISSION: {
            LIST: `${RI_BASE}/accounting/sliding-commission`,
            GET: `${RI_BASE}/accounting/sliding-commission/:id`,
            CALCULATE: `${RI_BASE}/accounting/sliding-commission/calculate`,
            CONFIRM: `${RI_BASE}/accounting/sliding-commission/:id/confirm`,
        },
        // Bordereaux
        BORDEREAUX: {
            LIST: `${RI_BASE}/accounting/bordereaux`,
            GET: `${RI_BASE}/accounting/bordereaux/:id`,
            GENERATE: `${RI_BASE}/accounting/bordereaux/generate`,
            SEND: `${RI_BASE}/accounting/bordereaux/:id/send`,
        },
        // Cash Calls
        CASH_CALLS: {
            LIST: `${RI_BASE}/accounting/cash-calls`,
            GET: `${RI_BASE}/accounting/cash-calls/:id`,
            CREATE: `${RI_BASE}/accounting/cash-calls`,
            SEND: `${RI_BASE}/accounting/cash-calls/:id/send`,
            RECEIVE: `${RI_BASE}/accounting/cash-calls/:id/receive`,
        },
        // Receipts
        RECEIPTS: {
            LIST: `${RI_BASE}/accounting/receipts`,
            GET: `${RI_BASE}/accounting/receipts/:id`,
            CREATE: `${RI_BASE}/accounting/receipts`,
            UPDATE: `${RI_BASE}/accounting/receipts/:id`,
        },
        // Statements
        STATEMENTS: {
            LIST: `${RI_BASE}/accounting/statements`,
            GET: `${RI_BASE}/accounting/statements/:id`,
            GENERATE: `${RI_BASE}/accounting/statements/generate`,
            SEND: `${RI_BASE}/accounting/statements/:id/send`,
            CONFIRM: `${RI_BASE}/accounting/statements/:id/confirm`,
        },
    },

    // Performance & Reports
    PERFORMANCE: {
        TREATY_PERFORMANCE: `${RI_BASE}/performance/treaty`,
        EXPOSURE_ANALYSIS: `${RI_BASE}/performance/exposure`,
        LOSS_RATIO: `${RI_BASE}/performance/loss-ratio`,
        COMMISSION_ANALYSIS: `${RI_BASE}/performance/commission`,
    },

    REPORTS: {
        IRDA_REPORTS: `${RI_BASE}/reports/irda`,
        ACCOUNTING_REPORTS: `${RI_BASE}/reports/accounting`,
        CLAIMS_REPORTS: `${RI_BASE}/reports/claims`,
        TREATY_REPORTS: `${RI_BASE}/reports/treaty`,
    },

    // Dashboard
    DASHBOARD: {
        KPI: `${RI_BASE}/dashboard/kpi`,
        CHARTS: `${RI_BASE}/dashboard/charts`,
        ALERTS: `${RI_BASE}/dashboard/alerts`,
        RECENT_ACTIVITY: `${RI_BASE}/dashboard/recent-activity`,
    },
} as const

// Query keys for React Query
export const RI_QUERY_KEYS = {
    // Masters
    countries: ['ri', 'masters', 'countries'] as const,
    currencies: ['ri', 'masters', 'currencies'] as const,
    reinsurers: ['ri', 'masters', 'reinsurers'] as const,
    brokers: ['ri', 'masters', 'brokers'] as const,
    ratingAuthorities: ['ri', 'masters', 'ratingAuthorities'] as const,
    reinsurerRatings: ['ri', 'masters', 'reinsurerRatings'] as const,
    accountingYears: ['ri', 'masters', 'accountingYears'] as const,

    // Products
    lob: ['ri', 'products', 'lob'] as const,
    departments: ['ri', 'products', 'departments'] as const,
    products: ['ri', 'products', 'products'] as const,
    proportionalGroups: ['ri', 'products', 'proportionalGroups'] as const,
    nonProportionalGroups: ['ri', 'products', 'nonProportionalGroups'] as const,
    grading: ['ri', 'products', 'grading'] as const,
    pmlConfig: ['ri', 'products', 'pmlConfig'] as const,
    riLimits: ['ri', 'products', 'riLimits'] as const,
    piGnpi: ['ri', 'products', 'piGnpi'] as const,

    // Arrangements
    treaties: ['ri', 'arrangements', 'treaties'] as const,
    programs: ['ri', 'arrangements', 'programs'] as const,
    openingBalances: ['ri', 'arrangements', 'openingBalances'] as const,
    facultative: ['ri', 'arrangements', 'facultative'] as const,
    retrocession: ['ri', 'arrangements', 'retrocession'] as const,
    timetable: ['ri', 'arrangements', 'timetable'] as const,

    // Claims
    claims: ['ri', 'claims', 'claims'] as const,
    catEvents: ['ri', 'claims', 'catEvents'] as const,
    riskXl: ['ri', 'claims', 'riskXl'] as const,
    stopLoss: ['ri', 'claims', 'stopLoss'] as const,
    pla: ['ri', 'claims', 'pla'] as const,
    cla: ['ri', 'claims', 'cla'] as const,

    // Accounting
    proportionalAccounting: ['ri', 'accounting', 'proportional'] as const,
    nonProportionalAccounting: ['ri', 'accounting', 'nonProportional'] as const,
    settlements: ['ri', 'accounting', 'settlements'] as const,
    glEntries: ['ri', 'accounting', 'glEntries'] as const,
    portfolioTransfer: ['ri', 'accounting', 'portfolioTransfer'] as const,
    mdp: ['ri', 'accounting', 'mdp'] as const,
    profitCommission: ['ri', 'accounting', 'profitCommission'] as const,
    slidingCommission: ['ri', 'accounting', 'slidingCommission'] as const,
    bordereaux: ['ri', 'accounting', 'bordereaux'] as const,
    cashCalls: ['ri', 'accounting', 'cashCalls'] as const,
    receipts: ['ri', 'accounting', 'receipts'] as const,
    statements: ['ri', 'accounting', 'statements'] as const,

    // Dashboard
    dashboard: ['ri', 'dashboard'] as const,
} as const

// Cache times for React Query
export const RI_CACHE_TIMES = {
    MASTERS: 30 * 60 * 1000, // 30 minutes - relatively static
    LOOKUPS: 60 * 60 * 1000, // 1 hour - very static
    FINANCIAL: 2 * 60 * 1000, // 2 minutes - financial data
    REALTIME: 30 * 1000, // 30 seconds - dashboard, alerts
    DETAIL: 10 * 60 * 1000, // 10 minutes - detail views
} as const
