/**
 * Standard Section Names for Quote Wizard
 *
 * Defines consistent section names across all LOBs.
 * These map to ProductConfig keywordsection values.
 * Use as fallbacks when API doesn't provide LOB-specific sections.
 */

/**
 * Proposer/Customer sections - used across all LOBs
 */
export const PROPOSER_SECTIONS = {
    /** Basic proposer information (name, DOB, etc.) */
    INFO: 'PROPOSER_INFO',
    /** Registered/permanent address */
    ADDRESS: 'PROPOSER_ADDRESS',
    /** Contact details (phone, email) */
    CONTACT: 'PROPOSER_CONTACT',
    /** KYC information (PAN, Aadhaar, etc.) */
    KYC: 'PROPOSER_KYC',
    /** Communication address (if different from registered) */
    COMMUNICATION: 'PROPOSER_COMMUNICATION',
    /** Same as proposer toggle (for insured) */
    SAME_AS_PROPOSER: 'INSUREDSAMESECTION',
    /** Insured/Life assured section */
    INSURED: 'INSUREDSECTION',
    /** Legacy fallback section */
    FALLBACK: 'PROPOSER_PAGE',
} as const

/**
 * History/Claims sections - used across all LOBs
 */
export const HISTORY_SECTIONS = {
    /** Previous policy information */
    PREVIOUS_POLICY: 'PREVIOUSPOLICYSECTION',
    /** Claims history */
    CLAIMS: 'CLAIMS_HISTORY',
    /** Medical history (Life) */
    MEDICAL: 'MEDICALHISTORY',
} as const

/**
 * Coverage sections - generic patterns
 */
export const COVERAGE_SECTIONS = {
    /** Main coverage section */
    COVERAGE: 'COVERAGESECTION',
    /** Cover selection section */
    COVER: 'COVERSECTION',
    /** Risk location address */
    RISK_ADDRESS: 'RISKLOCATIONADDRESS',
    /** Risk page (legacy) */
    RISK_PAGE: 'RISK_PAGE',
} as const

/**
 * Beneficiary sections - Life LOB
 */
export const BENEFICIARY_SECTIONS = {
    /** Beneficiary details */
    BENEFICIARY: 'BENEFICIARYSECTION',
    /** Nominee details */
    NOMINEE: 'NOMINEESECTION',
} as const

/**
 * Life-specific sections
 */
export const LIFE_SECTIONS = {
    /** Investment details */
    INVESTMENT: 'INVESTMENTSECTION',
    /** Fund allocation */
    FUND_ALLOCATION: 'FUNDALLOCATION',
    /** Fund values */
    FUND_VALUE: 'FUNDVALUE',
    /** Premium section */
    PREMIUM: 'PREMIUMSECTION',
    /** Riders */
    RIDERS: 'RIDERS',
} as const

/**
 * Fire-specific sections
 */
export const FIRE_SECTIONS = {
    /** Policy basic info */
    POLICY_BASIC: 'POLICYBASICINFO',
    /** Floater address */
    FLOATER_ADDRESS: 'FLOATERADDRESS',
    /** Standard Fire Special Perils */
    SFSP: 'SFSP',
    /** Burglary */
    BURG: 'BURG',
    /** Loss of Profit */
    LOP: 'LOP',
    /** Third Party Liability */
    TPL: 'TPL',
    /** Workers Compensation */
    WC: 'WC',
    /** Machinery & Equipment */
    MEA: 'MEA',
    /** Directors & Officers */
    DNO: 'DNO',
    /** Transit */
    TRANSIT: 'TRANSIT',
    /** Baggage */
    BAGGAGE: 'BAGGAGE',
    /** Boiler */
    BOILER: 'BOILER',
    /** Fidelity */
    FIDELITY: 'FIDELITY',
    /** Glass */
    GLASS: 'GLASS',
    /** Personal Effects All Risks */
    PEAR: 'PEAR',
    /** Signage */
    SIGNAGE: 'SIGNAGE',
    /** Tenant */
    TENANT: 'TENANT',
} as const

/**
 * Engineering-specific sections
 */
export const ENGINEERING_SECTIONS = {
    /** Project information */
    PROJECT_INFO: 'PROJECT_INFO',
    /** Period of cover */
    PERIOD: 'PERIOD_OF_COVER',
    /** Risk assessment */
    RISK_ASSESSMENT: 'RISK_ASSESSMENT',
    /** Parties involved */
    PARTIES: 'PARTIES_SECTION',
    /** Site details */
    SITE: 'SITE_DETAILS',
} as const

/**
 * Marine-specific sections (MSV/MOP/MSTOP)
 */
export const MARINE_SECTIONS = {
    // Customer Info Step
    /** Customer information */
    CUSTOMER_INFO: 'CUSTOMER_INFO',
    /** Policy preferences */
    POLICY_PREFERENCES: 'POLICY_PREFERENCES',

    // Voyage Details Step
    /** Voyage details */
    VOYAGE_DETAILS: 'VOYAGE_DETAILS',
    /** Voyage dates */
    VOYAGE_DATES: 'VOYAGE_DATES',
    /** Origin details */
    ORIGIN_DETAILS: 'ORIGIN_DETAILS',
    /** Destination details */
    DESTINATION_DETAILS: 'DESTINATION_DETAILS',

    // Product Info Step
    /** Product information */
    PRODUCT_INFO: 'PRODUCT_INFO',
    /** Transit details */
    TRANSIT_DETAILS: 'TRANSIT_DETAILS',
    /** Transporter info */
    TRANSPORTER_INFO: 'TRANSPORTER_INFO',

    // Commodity Step
    /** Commodity details */
    COMMODITY_DETAILS: 'COMMODITY_DETAILS',
    /** Sum insured */
    SUM_INSURED: 'SUM_INSURED',

    // Cover Details Step
    /** Cover details */
    COVER_DETAILS: 'COVER_DETAILS',
    /** Deductibles */
    DEDUCTIBLES: 'DEDUCTIBLES',
    /** Additional coverages */
    ADDITIONAL_COVERAGES: 'ADDITIONAL_COVERAGES',

    // Claim History Step
    /** Claims history */
    CLAIMS_HISTORY: 'CLAIMS_HISTORY',
    /** Loss experience */
    LOSS_EXPERIENCE: 'LOSS_EXPERIENCE',

    // Proposer Step
    /** CKYC verification */
    CKYC_VERIFICATION: 'CKYC_VERIFICATION',
    /** Organization details */
    ORGANIZATION_DETAILS: 'ORGANIZATION_DETAILS',

    // Consignment Step
    /** Consignment details */
    CONSIGNMENT_DETAILS: 'CONSIGNMENT_DETAILS',
    /** Shipping documents */
    SHIPPING_DOCUMENTS: 'SHIPPING_DOCUMENTS',
    /** Consignor/Consignee */
    CONSIGNOR_CONSIGNEE: 'CONSIGNOR_CONSIGNEE',

    // Financier Step
    /** Financier details */
    FINANCIER_DETAILS: 'FINANCIER_DETAILS',
    /** E-Insurance */
    E_INSURANCE: 'E_INSURANCE',

    // Clauses Step
    /** Clauses */
    CLAUSES: 'CLAUSES',
    /** Warranties */
    WARRANTIES: 'WARRANTIES',
    /** Exclusions */
    EXCLUSIONS: 'EXCLUSIONS',
    /** Special conditions */
    SPECIAL_CONDITIONS: 'SPECIAL_CONDITIONS',
} as const

/**
 * Get all proposer-related section names as array
 * Useful for getSectionFields calls with multiple sections
 */
export const getProposerSectionNames = (): string[] => [
    PROPOSER_SECTIONS.INFO,
    PROPOSER_SECTIONS.ADDRESS,
    PROPOSER_SECTIONS.CONTACT,
    PROPOSER_SECTIONS.KYC,
    PROPOSER_SECTIONS.COMMUNICATION,
]

/**
 * Get all history-related section names as array
 */
export const getHistorySectionNames = (): string[] => [
    HISTORY_SECTIONS.PREVIOUS_POLICY,
    HISTORY_SECTIONS.CLAIMS,
    HISTORY_SECTIONS.MEDICAL,
]

/**
 * Get all marine-related section names as array
 */
export const getMarineSectionNames = (): string[] =>
    Object.values(MARINE_SECTIONS)

export type ProposerSectionKey = keyof typeof PROPOSER_SECTIONS
export type HistorySectionKey = keyof typeof HISTORY_SECTIONS
export type CoverageSectionKey = keyof typeof COVERAGE_SECTIONS
export type BeneficiarySectionKey = keyof typeof BENEFICIARY_SECTIONS
export type LifeSectionKey = keyof typeof LIFE_SECTIONS
export type FireSectionKey = keyof typeof FIRE_SECTIONS
export type EngineeringSectionKey = keyof typeof ENGINEERING_SECTIONS
export type MarineSectionKey = keyof typeof MARINE_SECTIONS
