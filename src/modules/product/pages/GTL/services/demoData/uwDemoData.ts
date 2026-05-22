// =============================================================================
// GTL UW Review Panel — Demo Data
// Realistic mock data for Group Term Life underwriting review
// 4 Indian company profiles with per-company demography, pricing, claims, etc.
// =============================================================================

import type {
    IGTLUWQuoteData,
    IGTLUWLoadingItem,
    IGTLUWCoverPremiumItem,
    IGTLUWCoverRateGroup,
    IGTLUWPremiumPipelineStep,
    IGTLUWMethodPremium,
    IGTLUWBlendingConfig,
    IGTLUWLimitItem,
    IGTLUWDemographyRow,
    IGTLUWCoverageFlag,
    IGTLUWReviewState,
} from '../../types/gtlUW.types'

// =============================================================================
// Helper — extract scalar from output map (keyed by "0")
// =============================================================================

const getScalar = (
    outputPR: Record<string, Record<string, unknown>>,
    key: string,
    fallback: number = 0
): number => {
    const entry = outputPR[key]
    if (!entry) return fallback
    const val = entry['0']
    return typeof val === 'number' ? val : fallback
}

/** Build output-PR record from flat key-value pairs */
export const buildOutputPR = (
    flat: Record<string, number>
): Record<string, Record<string, unknown>> => {
    const result: Record<string, Record<string, unknown>> = {}
    for (const [key, value] of Object.entries(flat)) {
        result[key] = { '0': value }
    }
    return result
}

// =============================================================================
// Company Key Type
// =============================================================================

export type GTLDemoCompanyKey =
    | 'nexusTech'
    | 'bharatHeavy'
    | 'samridhiFinancial'
    | 'pinnacleInfra'

// =============================================================================
// Company Profile Interface
// =============================================================================

interface IGTLDemoCompanyProfile {
    key: GTLDemoCompanyKey
    name: string
    pan: string
    industry: string
    industryCategory: string
    lives: number
    avgSalary: number
    avgAge: number
    saType: string
    saMultiplier: number
    totalSA: number
    freeCoverLimit: number
    occupationClassMix: Record<string, number>
    contactPerson: string
    email: string
    phone: string
    schemeType: string
    fundingType: string
    businessType: string
    renewalCount: number
    description: string
}

// =============================================================================
// 4 Indian Company Profiles
// =============================================================================

const NEXUS_TECH: IGTLDemoCompanyProfile = {
    key: 'nexusTech',
    name: 'Nexus Tech Solutions Pvt. Ltd.',
    pan: 'AABCN1234A',
    industry: 'IT',
    industryCategory: 'PREFERRED',
    lives: 2500,
    avgSalary: 1440000,
    avgAge: 31.2,
    saType: 'MULTIPLESAL',
    saMultiplier: 3,
    totalSA: 10800000000,
    freeCoverLimit: 10000000,
    occupationClassMix: { CLASS1: 88, CLASS2: 10, CLASS3: 2 },
    contactPerson: 'Arjun Mehta',
    email: 'arjun.mehta@nexustech.in',
    phone: '+919876543210',
    schemeType: 'EMPLOYEREMPLOYEE',
    fundingType: 'NONCONTRIBUTORY',
    businessType: 'NEWBUSINESS',
    renewalCount: 0,
    description:
        'IT/Software, 2,500 lives, Class I dominant — young workforce, low mortality risk',
}

const BHARAT_HEAVY: IGTLDemoCompanyProfile = {
    key: 'bharatHeavy',
    name: 'Bharat Heavy Industries Ltd.',
    pan: 'AABCB5678B',
    industry: 'MANUFACTURING',
    industryCategory: 'CAUTION',
    lives: 8000,
    avgSalary: 540000,
    avgAge: 42.8,
    saType: 'FLAT',
    saMultiplier: 1,
    totalSA: 4000000000,
    freeCoverLimit: 10000000,
    occupationClassMix: { CLASS1: 20, CLASS2: 35, CLASS3: 30, CLASS4: 15 },
    contactPerson: 'Suresh Patil',
    email: 'suresh.patil@bharatheavy.co.in',
    phone: '+919812345678',
    schemeType: 'EMPLOYEREMPLOYEE',
    fundingType: 'NONCONTRIBUTORY',
    businessType: 'RENEWAL',
    renewalCount: 5,
    description:
        'Manufacturing, 8,000 lives, Class II-III mix — older workforce, industrial hazard loadings',
}

const SAMRIDHI_FINANCIAL: IGTLDemoCompanyProfile = {
    key: 'samridhiFinancial',
    name: 'Samridhi Financial Services Ltd.',
    pan: 'AABCS9012C',
    industry: 'BFSI',
    industryCategory: 'PREFERRED',
    lives: 1200,
    avgSalary: 1800000,
    avgAge: 33.5,
    saType: 'GRADED',
    saMultiplier: 1,
    totalSA: 6000000000,
    freeCoverLimit: 10000000,
    occupationClassMix: { CLASS1: 95, CLASS2: 5 },
    contactPerson: 'Priya Sharma',
    email: 'priya.sharma@samridhifs.com',
    phone: '+919923456789',
    schemeType: 'EMPLOYEREMPLOYEE',
    fundingType: 'CONTRIBUTORY',
    businessType: 'NEWBUSINESS',
    renewalCount: 0,
    description:
        'BFSI, 1,200 lives, Class I only — high SA per life, excellent risk profile',
}

const PINNACLE_INFRA: IGTLDemoCompanyProfile = {
    key: 'pinnacleInfra',
    name: 'Pinnacle Infra Projects Ltd.',
    pan: 'AABCP3456D',
    industry: 'CONSTRUCTION',
    industryCategory: 'DECLINE',
    lives: 4500,
    avgSalary: 360000,
    avgAge: 38.6,
    saType: 'FLAT',
    saMultiplier: 1,
    totalSA: 2250000000,
    freeCoverLimit: 5000000,
    occupationClassMix: { CLASS1: 10, CLASS2: 20, CLASS3: 40, CLASS4: 30 },
    contactPerson: 'Vikram Singh Rathore',
    email: 'vikram.rathore@pinnacleinfra.in',
    phone: '+919934567890',
    schemeType: 'EMPLOYEREMPLOYEE',
    fundingType: 'NONCONTRIBUTORY',
    businessType: 'ROLLOVER',
    renewalCount: 2,
    description:
        'Construction, 4,500 lives, Class III-IV heavy — high occupational hazard, adverse claims history',
}

/** Exported company profiles map */
export const GTL_DEMO_COMPANIES: Record<
    GTLDemoCompanyKey,
    IGTLDemoCompanyProfile
> = {
    nexusTech: NEXUS_TECH,
    bharatHeavy: BHARAT_HEAVY,
    samridhiFinancial: SAMRIDHI_FINANCIAL,
    pinnacleInfra: PINNACLE_INFRA,
}

// =============================================================================
// Per-Company Output PR Data
// Mortality rates referenced from IALM 2012-14 (Indian Assured Lives Mortality)
// Base qx rates (per 1000): age 25 ~ 0.79, age 35 ~ 1.13, age 45 ~ 2.48,
//   age 55 ~ 6.82, age 60 ~ 11.4, age 65 ~ 18.9
// =============================================================================

const NEXUS_TECH_OUTPUT: Record<string, number> = {
    // Premiums
    GST_RATE: 0.18,
    GST: 648432.0,
    BASIC_PREM: 1944000.0,
    PREM_CALC: 1944000.0,
    FINAL_PREM: 3602400.0,
    GROSS_PREM: 3602400.0,
    PREMIUM_WITH_TAX: 4250832.0,
    TOTAL_PREM_BEFORE_TAX: 3602400.0,
    RISK_PREM: 2527200.0,
    TAX_AMOUNT: 648432.0,

    // Base mortality — weighted avg rate per mille = 1.80 (young IT workforce)
    BASE_RATE_PER_MILLE: 1.8,
    MORTALITY_RATE: 0.0018,
    TOTAL_SA: 10800000000,

    // Mortality by age band (per 1000 SA, IALM-based with Class I adjustment)
    MORTALITY_18_25: 0.72,
    MORTALITY_26_35: 0.98,
    MORTALITY_36_45: 2.15,
    MORTALITY_46_55: 5.9,
    MORTALITY_56_60: 9.8,
    MORTALITY_61_65: 16.2,

    // Risk loadings
    OCCUPATION_LOADING_RATE: 0.02,
    AGE_LOADING_RATE: -0.05,
    GROUP_SIZE_RATE: -0.08,
    INDUSTRY_RATE: -0.05,
    CLAIMS_EXPERIENCE_RATE: 0.0,
    FCL_LOADING_RATE: 0.03,
    ADDLOADDISC_RATE: 0.0,

    OCCUPATION_LOADING_PREM: 38880.0,
    AGE_LOADING_PREM: -97200.0,
    GROUP_SIZE_PREM: -155520.0,
    INDUSTRY_PREM: -97200.0,
    CLAIMS_EXPERIENCE_PREM: 0.0,
    FCL_LOADING_PREM: 58320.0,
    ADDLOADDISC_PREM: 0.0,

    // Commercials
    BROKERAGE_RATE: 0.075,
    REINSURANCE_RATE: 0.04,
    ADMIN_EXPENSE_RATE: 0.03,
    PROFIT_MARGIN_RATE: 0.06,

    BROKERAGE_PREM: 270180.0,
    REINSURANCE_PREM: 144096.0,
    ADMIN_EXPENSE_PREM: 108072.0,
    PROFIT_MARGIN_PREM: 216144.0,

    // Rider premiums
    BASEGTL_PREM: 1944000.0,
    ADB_PREM: 388800.0,
    ATPD_PREM: 194400.0,
    CI_PREM: 291600.0,
    TI_PREM: 97200.0,
    WOP_PREM: 48600.0,
    SPOUSECOVER_PREM: 136080.0,
    CHILDEDU_PREM: 77760.0,
    ADDON_TOTAL_PREM: 1234440.0,

    // Method premiums
    RATEPERMILLE_PREM_EXCL_GST: 3602400.0,
    AGEBANDRATING_PREM_EXCL_GST: 3485220.0,
    EXPERIENCERATING_PREM_EXCL_GST: 0.0,
    OCCUPATIONRATING_PREM_EXCL_GST: 0.0,

    // FCL
    FREE_COVER_LIMIT: 10000000,
    ABOVE_FCL_LIVES: 85,
    ABOVE_FCL_SA: 1275000000,

    // Experience (new business — no history)
    ICR: 0.0,
    CREDIBILITY_FACTOR: 0.0,
    EXPECTED_CLAIMS: 0,
    ACTUAL_CLAIMS: 0,
    CLAIM_COUNT: 0,
    ANNUALIZED_PREMIUM: 0,

    // Other
    TOTAL_LIVES: 2500,
    AVG_AGE: 31.2,
    AVG_SALARY: 1440000,
}

const BHARAT_HEAVY_OUTPUT: Record<string, number> = {
    GST_RATE: 0.18,
    GST: 1837296.0,
    BASIC_PREM: 7200000.0,
    PREM_CALC: 7200000.0,
    FINAL_PREM: 10207200.0,
    GROSS_PREM: 10207200.0,
    PREMIUM_WITH_TAX: 12044496.0,
    TOTAL_PREM_BEFORE_TAX: 10207200.0,
    RISK_PREM: 7560000.0,
    TAX_AMOUNT: 1837296.0,

    // Base mortality — weighted avg rate per mille = 3.60 (older, industrial workforce)
    BASE_RATE_PER_MILLE: 3.6,
    MORTALITY_RATE: 0.0036,
    TOTAL_SA: 4000000000,

    // Mortality by age band (IALM-based with Class II-III adjustment, higher loadings)
    MORTALITY_18_25: 0.96,
    MORTALITY_26_35: 1.52,
    MORTALITY_36_45: 3.65,
    MORTALITY_46_55: 8.92,
    MORTALITY_56_60: 15.4,
    MORTALITY_61_65: 24.8,

    // Risk loadings — heavier due to occupation/industry
    OCCUPATION_LOADING_RATE: 0.25,
    AGE_LOADING_RATE: 0.15,
    GROUP_SIZE_RATE: -0.1,
    INDUSTRY_RATE: 0.12,
    CLAIMS_EXPERIENCE_RATE: 0.18,
    FCL_LOADING_RATE: 0.04,
    ADDLOADDISC_RATE: 0.0,

    OCCUPATION_LOADING_PREM: 1800000.0,
    AGE_LOADING_PREM: 1080000.0,
    GROUP_SIZE_PREM: -720000.0,
    INDUSTRY_PREM: 864000.0,
    CLAIMS_EXPERIENCE_PREM: 1296000.0,
    FCL_LOADING_PREM: 288000.0,
    ADDLOADDISC_PREM: 0.0,

    BROKERAGE_RATE: 0.065,
    REINSURANCE_RATE: 0.06,
    ADMIN_EXPENSE_RATE: 0.025,
    PROFIT_MARGIN_RATE: 0.05,

    BROKERAGE_PREM: 663468.0,
    REINSURANCE_PREM: 612432.0,
    ADMIN_EXPENSE_PREM: 255180.0,
    PROFIT_MARGIN_PREM: 510360.0,

    // Rider premiums — no WOP / child edu for manufacturing
    BASEGTL_PREM: 7200000.0,
    ADB_PREM: 1440000.0,
    ATPD_PREM: 720000.0,
    CI_PREM: 0.0,
    TI_PREM: 360000.0,
    WOP_PREM: 0.0,
    SPOUSECOVER_PREM: 0.0,
    CHILDEDU_PREM: 0.0,
    ADDON_TOTAL_PREM: 2520000.0,

    RATEPERMILLE_PREM_EXCL_GST: 10207200.0,
    AGEBANDRATING_PREM_EXCL_GST: 9856000.0,
    EXPERIENCERATING_PREM_EXCL_GST: 10850000.0,
    OCCUPATIONRATING_PREM_EXCL_GST: 10540000.0,

    FREE_COVER_LIMIT: 10000000,
    ABOVE_FCL_LIVES: 0,
    ABOVE_FCL_SA: 0,

    // Experience (renewal with 5 years history)
    ICR: 0.72,
    CREDIBILITY_FACTOR: 0.65,
    EXPECTED_CLAIMS: 18,
    ACTUAL_CLAIMS: 14,
    CLAIM_COUNT: 14,
    ANNUALIZED_PREMIUM: 9500000,

    TOTAL_LIVES: 8000,
    AVG_AGE: 42.8,
    AVG_SALARY: 540000,
}

const SAMRIDHI_FINANCIAL_OUTPUT: Record<string, number> = {
    GST_RATE: 0.18,
    GST: 453600.0,
    BASIC_PREM: 1260000.0,
    PREM_CALC: 1260000.0,
    FINAL_PREM: 2520000.0,
    GROSS_PREM: 2520000.0,
    PREMIUM_WITH_TAX: 2973600.0,
    TOTAL_PREM_BEFORE_TAX: 2520000.0,
    RISK_PREM: 1764000.0,
    TAX_AMOUNT: 453600.0,

    // Base mortality — weighted avg rate per mille = 2.10 (BFSI, young, Class I)
    BASE_RATE_PER_MILLE: 2.1,
    MORTALITY_RATE: 0.0021,
    TOTAL_SA: 6000000000,

    // Mortality by age band (IALM-based, clean Class I)
    MORTALITY_18_25: 0.7,
    MORTALITY_26_35: 0.95,
    MORTALITY_36_45: 2.1,
    MORTALITY_46_55: 5.75,
    MORTALITY_56_60: 9.6,
    MORTALITY_61_65: 15.8,

    // Risk loadings — favorable profile
    OCCUPATION_LOADING_RATE: 0.0,
    AGE_LOADING_RATE: -0.03,
    GROUP_SIZE_RATE: -0.03,
    INDUSTRY_RATE: -0.05,
    CLAIMS_EXPERIENCE_RATE: 0.0,
    FCL_LOADING_RATE: 0.06,
    ADDLOADDISC_RATE: -0.02,

    OCCUPATION_LOADING_PREM: 0.0,
    AGE_LOADING_PREM: -37800.0,
    GROUP_SIZE_PREM: -37800.0,
    INDUSTRY_PREM: -63000.0,
    CLAIMS_EXPERIENCE_PREM: 0.0,
    FCL_LOADING_PREM: 75600.0,
    ADDLOADDISC_PREM: -25200.0,

    BROKERAGE_RATE: 0.08,
    REINSURANCE_RATE: 0.055,
    ADMIN_EXPENSE_RATE: 0.03,
    PROFIT_MARGIN_RATE: 0.07,

    BROKERAGE_PREM: 201600.0,
    REINSURANCE_PREM: 138600.0,
    ADMIN_EXPENSE_PREM: 75600.0,
    PROFIT_MARGIN_PREM: 176400.0,

    // Rider premiums — full rider suite for BFSI
    BASEGTL_PREM: 1260000.0,
    ADB_PREM: 252000.0,
    ATPD_PREM: 126000.0,
    CI_PREM: 378000.0,
    TI_PREM: 63000.0,
    WOP_PREM: 31500.0,
    SPOUSECOVER_PREM: 176400.0,
    CHILDEDU_PREM: 100800.0,
    ADDON_TOTAL_PREM: 1127700.0,

    RATEPERMILLE_PREM_EXCL_GST: 2520000.0,
    AGEBANDRATING_PREM_EXCL_GST: 2436000.0,
    EXPERIENCERATING_PREM_EXCL_GST: 0.0,
    OCCUPATIONRATING_PREM_EXCL_GST: 0.0,

    FREE_COVER_LIMIT: 10000000,
    ABOVE_FCL_LIVES: 120,
    ABOVE_FCL_SA: 2400000000,

    ICR: 0.0,
    CREDIBILITY_FACTOR: 0.0,
    EXPECTED_CLAIMS: 0,
    ACTUAL_CLAIMS: 0,
    CLAIM_COUNT: 0,
    ANNUALIZED_PREMIUM: 0,

    TOTAL_LIVES: 1200,
    AVG_AGE: 33.5,
    AVG_SALARY: 1800000,
}

const PINNACLE_INFRA_OUTPUT: Record<string, number> = {
    GST_RATE: 0.18,
    GST: 1312200.0,
    BASIC_PREM: 4500000.0,
    PREM_CALC: 4500000.0,
    FINAL_PREM: 7290000.0,
    GROSS_PREM: 7290000.0,
    PREMIUM_WITH_TAX: 8602200.0,
    TOTAL_PREM_BEFORE_TAX: 7290000.0,
    RISK_PREM: 5400000.0,
    TAX_AMOUNT: 1312200.0,

    // Base mortality — weighted avg rate per mille = 4.00 (construction, high hazard)
    BASE_RATE_PER_MILLE: 4.0,
    MORTALITY_RATE: 0.004,
    TOTAL_SA: 2250000000,

    // Mortality by age band (IALM-based with Class III-IV hazardous adjustments)
    MORTALITY_18_25: 1.28,
    MORTALITY_26_35: 1.85,
    MORTALITY_36_45: 4.2,
    MORTALITY_46_55: 10.5,
    MORTALITY_56_60: 18.8,
    MORTALITY_61_65: 28.5,

    // Risk loadings — very heavy due to occupation/industry/claims
    OCCUPATION_LOADING_RATE: 0.35,
    AGE_LOADING_RATE: 0.1,
    GROUP_SIZE_RATE: -0.06,
    INDUSTRY_RATE: 0.2,
    CLAIMS_EXPERIENCE_RATE: 0.25,
    FCL_LOADING_RATE: 0.02,
    ADDLOADDISC_RATE: 0.0,

    OCCUPATION_LOADING_PREM: 1575000.0,
    AGE_LOADING_PREM: 450000.0,
    GROUP_SIZE_PREM: -270000.0,
    INDUSTRY_PREM: 900000.0,
    CLAIMS_EXPERIENCE_PREM: 1125000.0,
    FCL_LOADING_PREM: 90000.0,
    ADDLOADDISC_PREM: 0.0,

    BROKERAGE_RATE: 0.06,
    REINSURANCE_RATE: 0.07,
    ADMIN_EXPENSE_RATE: 0.025,
    PROFIT_MARGIN_RATE: 0.045,

    BROKERAGE_PREM: 437400.0,
    REINSURANCE_PREM: 510300.0,
    ADMIN_EXPENSE_PREM: 182250.0,
    PROFIT_MARGIN_PREM: 328050.0,

    // Rider premiums — limited riders, ADB/ATPD only
    BASEGTL_PREM: 4500000.0,
    ADB_PREM: 1350000.0,
    ATPD_PREM: 675000.0,
    CI_PREM: 0.0,
    TI_PREM: 0.0,
    WOP_PREM: 0.0,
    SPOUSECOVER_PREM: 0.0,
    CHILDEDU_PREM: 0.0,
    ADDON_TOTAL_PREM: 2025000.0,

    RATEPERMILLE_PREM_EXCL_GST: 7290000.0,
    AGEBANDRATING_PREM_EXCL_GST: 7050000.0,
    EXPERIENCERATING_PREM_EXCL_GST: 7850000.0,
    OCCUPATIONRATING_PREM_EXCL_GST: 7620000.0,

    FREE_COVER_LIMIT: 5000000,
    ABOVE_FCL_LIVES: 0,
    ABOVE_FCL_SA: 0,

    // Experience (rollover with adverse claims)
    ICR: 0.92,
    CREDIBILITY_FACTOR: 0.55,
    EXPECTED_CLAIMS: 12,
    ACTUAL_CLAIMS: 16,
    CLAIM_COUNT: 16,
    ANNUALIZED_PREMIUM: 6800000,

    TOTAL_LIVES: 4500,
    AVG_AGE: 38.6,
    AVG_SALARY: 360000,
}

export const COMPANY_OUTPUTS: Record<
    GTLDemoCompanyKey,
    Record<string, number>
> = {
    nexusTech: NEXUS_TECH_OUTPUT,
    bharatHeavy: BHARAT_HEAVY_OUTPUT,
    samridhiFinancial: SAMRIDHI_FINANCIAL_OUTPUT,
    pinnacleInfra: PINNACLE_INFRA_OUTPUT,
}

// =============================================================================
// Per-Company Demography
// =============================================================================

const NEXUS_TECH_DEMOGRAPHY: IGTLUWDemographyRow[] = [
    // Class I — dominant (88%)
    {
        sumAssured: 4320000,
        fromAge: 18,
        toAge: 25,
        count: 550,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 4320000,
        fromAge: 26,
        toAge: 35,
        count: 825,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 4320000,
        fromAge: 36,
        toAge: 45,
        count: 475,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 4320000,
        fromAge: 46,
        toAge: 55,
        count: 275,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 4320000,
        fromAge: 56,
        toAge: 60,
        count: 55,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 4320000,
        fromAge: 61,
        toAge: 65,
        count: 20,
        occupationClass: 'CLASS1',
    },
    // Class II (10%)
    {
        sumAssured: 4320000,
        fromAge: 18,
        toAge: 25,
        count: 50,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 4320000,
        fromAge: 26,
        toAge: 35,
        count: 80,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 4320000,
        fromAge: 36,
        toAge: 45,
        count: 65,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 4320000,
        fromAge: 46,
        toAge: 55,
        count: 40,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 4320000,
        fromAge: 56,
        toAge: 60,
        count: 15,
        occupationClass: 'CLASS2',
    },
    // Class III (2%)
    {
        sumAssured: 4320000,
        fromAge: 26,
        toAge: 35,
        count: 25,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 4320000,
        fromAge: 36,
        toAge: 45,
        count: 20,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 4320000,
        fromAge: 46,
        toAge: 55,
        count: 5,
        occupationClass: 'CLASS3',
    },
]

const BHARAT_HEAVY_DEMOGRAPHY: IGTLUWDemographyRow[] = [
    // Class I (20%) — admin, management
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 160,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 320,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 400,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 480,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 200,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 40,
        occupationClass: 'CLASS1',
    },
    // Class II (35%) — skilled technicians, supervisors
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 280,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 560,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 700,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 640,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 480,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 140,
        occupationClass: 'CLASS2',
    },
    // Class III (30%) — machine operators, plant workers
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 240,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 480,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 600,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 560,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 400,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 120,
        occupationClass: 'CLASS3',
    },
    // Class IV (15%) — heavy machinery, furnace, welding
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 120,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 240,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 360,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 280,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 160,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 40,
        occupationClass: 'CLASS4',
    },
]

const SAMRIDHI_FINANCIAL_DEMOGRAPHY: IGTLUWDemographyRow[] = [
    // Class I (95%) — graded SA by seniority (age proxy)
    {
        sumAssured: 2500000,
        fromAge: 18,
        toAge: 25,
        count: 180,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 5000000,
        fromAge: 26,
        toAge: 35,
        count: 420,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 7500000,
        fromAge: 36,
        toAge: 45,
        count: 300,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 10000000,
        fromAge: 46,
        toAge: 55,
        count: 180,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 10000000,
        fromAge: 56,
        toAge: 60,
        count: 48,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 10000000,
        fromAge: 61,
        toAge: 65,
        count: 12,
        occupationClass: 'CLASS1',
    },
    // Class II (5%) — field sales
    {
        sumAssured: 2500000,
        fromAge: 18,
        toAge: 25,
        count: 12,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 5000000,
        fromAge: 26,
        toAge: 35,
        count: 24,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 7500000,
        fromAge: 36,
        toAge: 45,
        count: 18,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 10000000,
        fromAge: 46,
        toAge: 55,
        count: 6,
        occupationClass: 'CLASS2',
    },
]

const PINNACLE_INFRA_DEMOGRAPHY: IGTLUWDemographyRow[] = [
    // Class I (10%) — office staff, project managers
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 45,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 90,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 135,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 112,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 45,
        occupationClass: 'CLASS1',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 23,
        occupationClass: 'CLASS1',
    },
    // Class II (20%) — site supervisors, electricians
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 90,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 180,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 270,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 225,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 90,
        occupationClass: 'CLASS2',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 45,
        occupationClass: 'CLASS2',
    },
    // Class III (40%) — masons, carpenters, riggers
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 180,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 360,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 540,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 450,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 180,
        occupationClass: 'CLASS3',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 90,
        occupationClass: 'CLASS3',
    },
    // Class IV (30%) — crane operators, demolition, excavation
    {
        sumAssured: 500000,
        fromAge: 18,
        toAge: 25,
        count: 135,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 26,
        toAge: 35,
        count: 270,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 36,
        toAge: 45,
        count: 405,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 46,
        toAge: 55,
        count: 337,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 56,
        toAge: 60,
        count: 135,
        occupationClass: 'CLASS4',
    },
    {
        sumAssured: 500000,
        fromAge: 61,
        toAge: 65,
        count: 68,
        occupationClass: 'CLASS4',
    },
]

export const COMPANY_DEMOGRAPHY: Record<
    GTLDemoCompanyKey,
    IGTLUWDemographyRow[]
> = {
    nexusTech: NEXUS_TECH_DEMOGRAPHY,
    bharatHeavy: BHARAT_HEAVY_DEMOGRAPHY,
    samridhiFinancial: SAMRIDHI_FINANCIAL_DEMOGRAPHY,
    pinnacleInfra: PINNACLE_INFRA_DEMOGRAPHY,
}

// =============================================================================
// Per-Company Coverage Flags
// =============================================================================

const NEXUS_TECH_FLAGS: IGTLUWCoverageFlag[] = [
    { code: 'BASEGTL_FLAG', label: 'Base GTL Cover', isEnabled: true },
    { code: 'ADB_FLAG', label: 'Accidental Death Benefit', isEnabled: true },
    {
        code: 'ATPD_FLAG',
        label: 'Accidental Total & Permanent Disability',
        isEnabled: true,
    },
    { code: 'CI_FLAG', label: 'Critical Illness', isEnabled: true },
    { code: 'TI_FLAG', label: 'Terminal Illness', isEnabled: true },
    { code: 'WOP_FLAG', label: 'Waiver of Premium', isEnabled: true },
    { code: 'SPOUSECOVER_FLAG', label: 'Spouse Cover', isEnabled: true },
    {
        code: 'CHILDEDU_FLAG',
        label: 'Children Education Benefit',
        isEnabled: true,
    },
]

const BHARAT_HEAVY_FLAGS: IGTLUWCoverageFlag[] = [
    { code: 'BASEGTL_FLAG', label: 'Base GTL Cover', isEnabled: true },
    { code: 'ADB_FLAG', label: 'Accidental Death Benefit', isEnabled: true },
    {
        code: 'ATPD_FLAG',
        label: 'Accidental Total & Permanent Disability',
        isEnabled: true,
    },
    { code: 'CI_FLAG', label: 'Critical Illness', isEnabled: false },
    { code: 'TI_FLAG', label: 'Terminal Illness', isEnabled: true },
    { code: 'WOP_FLAG', label: 'Waiver of Premium', isEnabled: false },
    { code: 'SPOUSECOVER_FLAG', label: 'Spouse Cover', isEnabled: false },
    {
        code: 'CHILDEDU_FLAG',
        label: 'Children Education Benefit',
        isEnabled: false,
    },
]

const SAMRIDHI_FINANCIAL_FLAGS: IGTLUWCoverageFlag[] = [
    { code: 'BASEGTL_FLAG', label: 'Base GTL Cover', isEnabled: true },
    { code: 'ADB_FLAG', label: 'Accidental Death Benefit', isEnabled: true },
    {
        code: 'ATPD_FLAG',
        label: 'Accidental Total & Permanent Disability',
        isEnabled: true,
    },
    { code: 'CI_FLAG', label: 'Critical Illness', isEnabled: true },
    { code: 'TI_FLAG', label: 'Terminal Illness', isEnabled: true },
    { code: 'WOP_FLAG', label: 'Waiver of Premium', isEnabled: true },
    { code: 'SPOUSECOVER_FLAG', label: 'Spouse Cover', isEnabled: true },
    {
        code: 'CHILDEDU_FLAG',
        label: 'Children Education Benefit',
        isEnabled: true,
    },
]

const PINNACLE_INFRA_FLAGS: IGTLUWCoverageFlag[] = [
    { code: 'BASEGTL_FLAG', label: 'Base GTL Cover', isEnabled: true },
    { code: 'ADB_FLAG', label: 'Accidental Death Benefit', isEnabled: true },
    {
        code: 'ATPD_FLAG',
        label: 'Accidental Total & Permanent Disability',
        isEnabled: true,
    },
    { code: 'CI_FLAG', label: 'Critical Illness', isEnabled: false },
    { code: 'TI_FLAG', label: 'Terminal Illness', isEnabled: false },
    { code: 'WOP_FLAG', label: 'Waiver of Premium', isEnabled: false },
    { code: 'SPOUSECOVER_FLAG', label: 'Spouse Cover', isEnabled: false },
    {
        code: 'CHILDEDU_FLAG',
        label: 'Children Education Benefit',
        isEnabled: false,
    },
]

export const COMPANY_FLAGS: Record<GTLDemoCompanyKey, IGTLUWCoverageFlag[]> = {
    nexusTech: NEXUS_TECH_FLAGS,
    bharatHeavy: BHARAT_HEAVY_FLAGS,
    samridhiFinancial: SAMRIDHI_FINANCIAL_FLAGS,
    pinnacleInfra: PINNACLE_INFRA_FLAGS,
}

// =============================================================================
// Per-Company Limits
// =============================================================================

const buildLimits = (
    profile: IGTLDemoCompanyProfile,
    flags: IGTLUWCoverageFlag[]
): IGTLUWLimitItem[] => {
    const isEnabled = (code: string) =>
        flags.find((f) => f.code === `${code}_FLAG`)?.isEnabled ?? false
    const maxSA =
        profile.saType === 'GRADED'
            ? 10000000
            : profile.saType === 'MULTIPLESAL'
              ? 15000000
              : 5000000

    const items: IGTLUWLimitItem[] = [
        {
            coverCode: 'BASEGTL',
            coverLabel: 'Base GTL Cover',
            limitType: ['FLATAMT'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_BASEGTL_MAXSA',
                            label: 'Max Sum Assured',
                            value: maxSA,
                            originalValue: maxSA,
                        },
                        {
                            key: 'LIM_BASEGTL_MINSA',
                            label: 'Min Sum Assured',
                            value: 100000,
                            originalValue: 100000,
                        },
                        {
                            key: 'LIM_BASEGTL_FCL',
                            label: 'Free Cover Limit',
                            value: profile.freeCoverLimit,
                            originalValue: profile.freeCoverLimit,
                        },
                    ],
                },
            ],
        },
    ]

    if (isEnabled('ADB')) {
        items.push({
            coverCode: 'ADB',
            coverLabel: 'Accidental Death Benefit',
            limitType: ['PCTOFSA'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_ADB_PCTOFSA',
                            label: '% of Base SA',
                            value: 1.0,
                            originalValue: 1.0,
                        },
                        {
                            key: 'LIM_ADB_MAXAMT',
                            label: 'Max ADB Amount',
                            value: maxSA,
                            originalValue: maxSA,
                        },
                    ],
                },
            ],
        })
    }

    if (isEnabled('ATPD')) {
        items.push({
            coverCode: 'ATPD',
            coverLabel: 'Accidental Total & Permanent Disability',
            limitType: ['PCTOFSA'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_ATPD_PCTOFSA',
                            label: '% of Base SA',
                            value: 1.0,
                            originalValue: 1.0,
                        },
                        {
                            key: 'LIM_ATPD_MAXAMT',
                            label: 'Max ATPD Amount',
                            value: maxSA,
                            originalValue: maxSA,
                        },
                    ],
                },
            ],
        })
    }

    if (isEnabled('CI')) {
        items.push({
            coverCode: 'CI',
            coverLabel: 'Critical Illness',
            limitType: ['FLATAMT'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_CI_FLATAMT',
                            label: 'CI Benefit Amount',
                            value: 500000,
                            originalValue: 500000,
                        },
                        {
                            key: 'LIM_CI_MAXAMT',
                            label: 'Max CI Amount',
                            value: 2500000,
                            originalValue: 2500000,
                        },
                        {
                            key: 'LIM_CI_WAITPERIOD',
                            label: 'Wait Period (days)',
                            value: 90,
                            originalValue: 90,
                        },
                    ],
                },
            ],
        })
    }

    if (isEnabled('TI')) {
        items.push({
            coverCode: 'TI',
            coverLabel: 'Terminal Illness',
            limitType: ['PCTOFSA'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_TI_PCTOFSA',
                            label: '% of Base SA (Advance)',
                            value: 0.5,
                            originalValue: 0.5,
                        },
                    ],
                },
            ],
        })
    }

    if (isEnabled('WOP')) {
        items.push({
            coverCode: 'WOP',
            coverLabel: 'Waiver of Premium',
            limitType: ['PERCENT'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_WOP_MAXPERIOD',
                            label: 'Max Waiver Period (years)',
                            value: 5,
                            originalValue: 5,
                        },
                    ],
                },
            ],
        })
    }

    if (isEnabled('SPOUSECOVER')) {
        items.push({
            coverCode: 'SPOUSECOVER',
            coverLabel: 'Spouse Cover',
            limitType: ['PCTOFSA'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_SPOUSECOVER_PCTOFSA',
                            label: '% of Base SA',
                            value: 0.5,
                            originalValue: 0.5,
                        },
                        {
                            key: 'LIM_SPOUSECOVER_MAXAMT',
                            label: 'Max Spouse SA',
                            value: 2000000,
                            originalValue: 2000000,
                        },
                    ],
                },
            ],
        })
    }

    if (isEnabled('CHILDEDU')) {
        items.push({
            coverCode: 'CHILDEDU',
            coverLabel: 'Children Education Benefit',
            limitType: ['FLATAMT'],
            rules: [
                {
                    ruleIndex: 0,
                    fields: [
                        {
                            key: 'LIM_CHILDEDU_FLATAMT',
                            label: 'Education Benefit Amount',
                            value: 100000,
                            originalValue: 100000,
                        },
                        {
                            key: 'LIM_CHILDEDU_MAXCHILDREN',
                            label: 'Max Children',
                            value: 2,
                            originalValue: 2,
                        },
                    ],
                },
            ],
        })
    }

    return items
}

// =============================================================================
// STP Rule Evaluation Results (per company)
// =============================================================================

interface ISTPRuleResult {
    ruleCode: string
    ruleName: string
    status: 'PASS' | 'FAIL' | 'WARNING'
    message: string
    threshold: string
    actualValue: string
}

const buildSTPRules = (
    profile: IGTLDemoCompanyProfile,
    output: Record<string, number>
): ISTPRuleResult[] => {
    const icr = output.ICR ?? 0
    const aboveFCL = output.ABOVE_FCL_LIVES ?? 0
    const hasClass4 = (profile.occupationClassMix['CLASS4'] ?? 0) > 0
    const class34Pct =
        (profile.occupationClassMix['CLASS3'] ?? 0) +
        (profile.occupationClassMix['CLASS4'] ?? 0)

    return [
        {
            ruleCode: 'STP_GROUP_SIZE',
            ruleName: 'Minimum Group Size',
            status: profile.lives >= 50 ? 'PASS' : 'FAIL',
            message:
                profile.lives >= 50
                    ? `Group has ${profile.lives} lives (>= 50)`
                    : `Group has ${profile.lives} lives (< 50 minimum)`,
            threshold: '>= 50 lives',
            actualValue: `${profile.lives} lives`,
        },
        {
            ruleCode: 'STP_ICR',
            ruleName: 'Incurred Claim Ratio',
            status: icr === 0 ? 'PASS' : icr < 0.8 ? 'PASS' : 'FAIL',
            message:
                icr === 0
                    ? 'New business — no claims history'
                    : `ICR is ${(icr * 100).toFixed(1)}%`,
            threshold: '< 80%',
            actualValue: icr === 0 ? 'N/A' : `${(icr * 100).toFixed(1)}%`,
        },
        {
            ruleCode: 'STP_FCL',
            ruleName: 'Free Cover Limit Compliance',
            status:
                aboveFCL === 0 ? 'PASS' : aboveFCL <= 10 ? 'WARNING' : 'FAIL',
            message:
                aboveFCL === 0
                    ? 'All lives within FCL'
                    : `${aboveFCL} lives above FCL of ${(profile.freeCoverLimit / 100000).toFixed(0)}L — medical underwriting required`,
            threshold: '0 lives above FCL',
            actualValue: `${aboveFCL} lives above`,
        },
        {
            ruleCode: 'STP_OCCUPATION',
            ruleName: 'Occupation Hazard Check',
            status: !hasClass4 ? 'PASS' : class34Pct <= 30 ? 'WARNING' : 'FAIL',
            message: !hasClass4
                ? 'No Class IV occupations'
                : `Class III/IV constitutes ${class34Pct}% of lives — ${class34Pct > 30 ? 'referral required' : 'within acceptable limits'}`,
            threshold: 'No Class IV or Class III/IV <= 30%',
            actualValue: hasClass4 ? `${class34Pct}% Class III/IV` : 'Clean',
        },
        {
            ruleCode: 'STP_MAX_AGE',
            ruleName: 'Maximum Entry Age',
            status: profile.avgAge <= 55 ? 'PASS' : 'FAIL',
            message: `Average age ${profile.avgAge} ${profile.avgAge <= 55 ? 'within' : 'exceeds'} acceptable range`,
            threshold: 'Avg age <= 55',
            actualValue: `${profile.avgAge} years`,
        },
        {
            ruleCode: 'STP_SA_LIMIT',
            ruleName: 'Maximum SA Per Life',
            status: aboveFCL === 0 ? 'PASS' : 'WARNING',
            message:
                aboveFCL === 0
                    ? 'All individual SA within limits'
                    : `${aboveFCL} members exceed FCL — reinsurance facultative required`,
            threshold: `<= ${(profile.freeCoverLimit / 100000).toFixed(0)}L per life`,
            actualValue: aboveFCL > 0 ? `${aboveFCL} exceed` : 'Compliant',
        },
        {
            ruleCode: 'STP_INDUSTRY',
            ruleName: 'Industry Risk Assessment',
            status:
                profile.industryCategory === 'PREFERRED'
                    ? 'PASS'
                    : profile.industryCategory === 'CAUTION'
                      ? 'WARNING'
                      : 'FAIL',
            message: `Industry category: ${profile.industryCategory}`,
            threshold: 'PREFERRED or STANDARD',
            actualValue: profile.industryCategory,
        },
    ]
}

// =============================================================================
// Claims History Data (per company)
// =============================================================================

interface IClaimsHistoryEntry {
    year: string
    policyYear: number
    livesAtStart: number
    claimsCount: number
    totalClaimAmount: number
    annualizedPremium: number
    icr: number
    avgClaimSize: number
    causeBreakdown: Record<string, number>
}

const BHARAT_HEAVY_CLAIMS: IClaimsHistoryEntry[] = [
    {
        year: '2021-22',
        policyYear: 1,
        livesAtStart: 7200,
        claimsCount: 8,
        totalClaimAmount: 3600000,
        annualizedPremium: 7800000,
        icr: 0.46,
        avgClaimSize: 450000,
        causeBreakdown: {
            'Natural Causes': 3,
            'Cardiac Arrest': 2,
            'Industrial Accident': 2,
            Cancer: 1,
        },
    },
    {
        year: '2022-23',
        policyYear: 2,
        livesAtStart: 7500,
        claimsCount: 11,
        totalClaimAmount: 5200000,
        annualizedPremium: 8200000,
        icr: 0.63,
        avgClaimSize: 472727,
        causeBreakdown: {
            'Natural Causes': 3,
            'Cardiac Arrest': 3,
            'Industrial Accident': 3,
            Cancer: 1,
            Stroke: 1,
        },
    },
    {
        year: '2023-24',
        policyYear: 3,
        livesAtStart: 7600,
        claimsCount: 10,
        totalClaimAmount: 4800000,
        annualizedPremium: 8600000,
        icr: 0.56,
        avgClaimSize: 480000,
        causeBreakdown: {
            'Natural Causes': 2,
            'Cardiac Arrest': 3,
            'Industrial Accident': 2,
            Cancer: 2,
            'Road Accident': 1,
        },
    },
    {
        year: '2024-25',
        policyYear: 4,
        livesAtStart: 7800,
        claimsCount: 12,
        totalClaimAmount: 5900000,
        annualizedPremium: 9000000,
        icr: 0.66,
        avgClaimSize: 491667,
        causeBreakdown: {
            'Natural Causes': 3,
            'Cardiac Arrest': 4,
            'Industrial Accident': 2,
            Cancer: 2,
            Stroke: 1,
        },
    },
    {
        year: '2025-26',
        policyYear: 5,
        livesAtStart: 8000,
        claimsCount: 14,
        totalClaimAmount: 6840000,
        annualizedPremium: 9500000,
        icr: 0.72,
        avgClaimSize: 488571,
        causeBreakdown: {
            'Natural Causes': 3,
            'Cardiac Arrest': 4,
            'Industrial Accident': 3,
            Cancer: 2,
            Stroke: 1,
            'Road Accident': 1,
        },
    },
]

const PINNACLE_INFRA_CLAIMS: IClaimsHistoryEntry[] = [
    {
        year: '2024-25',
        policyYear: 1,
        livesAtStart: 4200,
        claimsCount: 10,
        totalClaimAmount: 4400000,
        annualizedPremium: 6200000,
        icr: 0.71,
        avgClaimSize: 440000,
        causeBreakdown: {
            'Fall from Height': 3,
            'Industrial Accident': 3,
            'Cardiac Arrest': 2,
            'Natural Causes': 1,
            Electrocution: 1,
        },
    },
    {
        year: '2025-26',
        policyYear: 2,
        livesAtStart: 4500,
        claimsCount: 16,
        totalClaimAmount: 6256000,
        annualizedPremium: 6800000,
        icr: 0.92,
        avgClaimSize: 391000,
        causeBreakdown: {
            'Fall from Height': 5,
            'Industrial Accident': 4,
            'Cardiac Arrest': 3,
            Electrocution: 2,
            'Natural Causes': 1,
            'Crushing Injury': 1,
        },
    },
]

const COMPANY_CLAIMS: Record<GTLDemoCompanyKey, IClaimsHistoryEntry[]> = {
    nexusTech: [],
    bharatHeavy: BHARAT_HEAVY_CLAIMS,
    samridhiFinancial: [],
    pinnacleInfra: PINNACLE_INFRA_CLAIMS,
}

// =============================================================================
// Experience Rating Metrics (per company)
// =============================================================================

interface IExperienceRatingMetrics {
    icr: number
    credibilityFactor: number
    expectedClaimRate: number
    actualClaimRate: number
    expectedClaimsCount: number
    actualClaimsCount: number
    expectedClaimAmount: number
    actualClaimAmount: number
    burnPremium: number
    frequencyRate: number
    severityRate: number
    mortalityActualVsExpected: number
}

const buildExperienceMetrics = (
    profile: IGTLDemoCompanyProfile,
    output: Record<string, number>
): IExperienceRatingMetrics => {
    const icr = output.ICR ?? 0
    const credibility = output.CREDIBILITY_FACTOR ?? 0
    const expectedClaims = output.EXPECTED_CLAIMS ?? 0
    const actualClaims = output.ACTUAL_CLAIMS ?? 0
    const annPrem = output.ANNUALIZED_PREMIUM ?? 0

    return {
        icr,
        credibilityFactor: credibility,
        expectedClaimRate:
            profile.lives > 0 ? expectedClaims / profile.lives : 0,
        actualClaimRate: profile.lives > 0 ? actualClaims / profile.lives : 0,
        expectedClaimsCount: expectedClaims,
        actualClaimsCount: actualClaims,
        expectedClaimAmount:
            expectedClaims * (profile.totalSA / profile.lives) * 0.001,
        actualClaimAmount: annPrem > 0 ? annPrem * icr : 0,
        burnPremium: annPrem > 0 ? annPrem * icr * 1.15 : 0,
        frequencyRate:
            profile.lives > 0 ? (actualClaims / profile.lives) * 1000 : 0,
        severityRate: actualClaims > 0 ? (annPrem * icr) / actualClaims : 0,
        mortalityActualVsExpected:
            expectedClaims > 0 ? actualClaims / expectedClaims : 0,
    }
}

// =============================================================================
// Builder Functions — construct typed arrays from per-company output
// =============================================================================

const buildQuoteData = (
    companyKey: GTLDemoCompanyKey,
    quotationId: string,
    quotationGroupId: string
): IGTLUWQuoteData => {
    const profile = GTL_DEMO_COMPANIES[companyKey]
    const output = buildOutputPR(COMPANY_OUTPUTS[companyKey])
    const demography = COMPANY_DEMOGRAPHY[companyKey]
    const flags = COMPANY_FLAGS[companyKey]

    return {
        quotationId,
        quotationGroupId,
        proposerName: profile.name,
        contactPersonName: profile.contactPerson,
        proposerEmail: profile.email,
        proposerContact: profile.phone,
        status: 'UW-PENDING',
        effectiveDate: '2026-04-01',
        policyStartDate: '2026-04-01',
        policyEndDate: '2027-03-31',
        totalLives: profile.lives,
        productId: 27019,
        lob: 'LIFE',
        sublob: 'GTL',
        saType: profile.saType,
        saMultiplier: profile.saMultiplier,
        fundingType: profile.fundingType,
        businessType: profile.businessType,
        industryType: profile.industry,
        industryCategory: profile.industryCategory,
        schemeType: profile.schemeType,
        avgSalary: profile.avgSalary,
        avgAge: profile.avgAge,
        totalSA: profile.totalSA,
        freeCoverLimit: profile.freeCoverLimit,
        occupationClassMix: profile.occupationClassMix,
        inputData: {},
        outputData: output,
        demography,
        coverageFlags: flags,
    }
}

const buildLoadings = (companyKey: GTLDemoCompanyKey): IGTLUWLoadingItem[] => {
    const pr = buildOutputPR(COMPANY_OUTPUTS[companyKey])
    // Compute cover rates as proportion of base premium (for bidirectional sync)
    const basicPrem = getScalar(pr, 'BASIC_PREM')
    const coverRate = (coverPremKey: string) => {
        const prem = getScalar(pr, coverPremKey)
        return basicPrem > 0 ? prem / basicPrem : 0
    }
    const items: Omit<IGTLUWLoadingItem, 'rateRefKey' | 'premiumRefKey'>[] = [
        // Cover premiums
        {
            keyword: 'BASEGTL',
            label: 'Base GTL Cover',
            category: 'cover',
            originalRate: coverRate('BASEGTL_PREM'),
            modifiedRate: coverRate('BASEGTL_PREM'),
            rateKey: 'BASEGTL_RATE',
            premiumKeyword: 'BASEGTL_PREM',
            originalPremium: getScalar(pr, 'BASEGTL_PREM'),
            modifiedPremium: getScalar(pr, 'BASEGTL_PREM'),
            isEditable: true,
            coverCode: 'BASEGTL',
        },
        {
            keyword: 'ADB',
            label: 'Accidental Death Benefit',
            category: 'cover',
            originalRate: coverRate('ADB_PREM'),
            modifiedRate: coverRate('ADB_PREM'),
            rateKey: 'ADB_RATE',
            premiumKeyword: 'ADB_PREM',
            originalPremium: getScalar(pr, 'ADB_PREM'),
            modifiedPremium: getScalar(pr, 'ADB_PREM'),
            isEditable: true,
            coverCode: 'ADB',
        },
        {
            keyword: 'ATPD',
            label: 'Accidental Total & Permanent Disability',
            category: 'cover',
            originalRate: coverRate('ATPD_PREM'),
            modifiedRate: coverRate('ATPD_PREM'),
            rateKey: 'ATPD_RATE',
            premiumKeyword: 'ATPD_PREM',
            originalPremium: getScalar(pr, 'ATPD_PREM'),
            modifiedPremium: getScalar(pr, 'ATPD_PREM'),
            isEditable: true,
            coverCode: 'ATPD',
        },
        {
            keyword: 'CI',
            label: 'Critical Illness',
            category: 'cover',
            originalRate: coverRate('CI_PREM'),
            modifiedRate: coverRate('CI_PREM'),
            rateKey: 'CI_RATE',
            premiumKeyword: 'CI_PREM',
            originalPremium: getScalar(pr, 'CI_PREM'),
            modifiedPremium: getScalar(pr, 'CI_PREM'),
            isEditable: true,
            coverCode: 'CI',
        },
        {
            keyword: 'TI',
            label: 'Terminal Illness',
            category: 'cover',
            originalRate: coverRate('TI_PREM'),
            modifiedRate: coverRate('TI_PREM'),
            rateKey: 'TI_RATE',
            premiumKeyword: 'TI_PREM',
            originalPremium: getScalar(pr, 'TI_PREM'),
            modifiedPremium: getScalar(pr, 'TI_PREM'),
            isEditable: true,
            coverCode: 'TI',
        },
        {
            keyword: 'WOP',
            label: 'Waiver of Premium',
            category: 'cover',
            originalRate: coverRate('WOP_PREM'),
            modifiedRate: coverRate('WOP_PREM'),
            rateKey: 'WOP_RATE',
            premiumKeyword: 'WOP_PREM',
            originalPremium: getScalar(pr, 'WOP_PREM'),
            modifiedPremium: getScalar(pr, 'WOP_PREM'),
            isEditable: true,
            coverCode: 'WOP',
        },
        {
            keyword: 'SPOUSECOVER',
            label: 'Spouse Cover',
            category: 'cover',
            originalRate: coverRate('SPOUSECOVER_PREM'),
            modifiedRate: coverRate('SPOUSECOVER_PREM'),
            rateKey: 'SPOUSECOVER_RATE',
            premiumKeyword: 'SPOUSECOVER_PREM',
            originalPremium: getScalar(pr, 'SPOUSECOVER_PREM'),
            modifiedPremium: getScalar(pr, 'SPOUSECOVER_PREM'),
            isEditable: true,
            coverCode: 'SPOUSECOVER',
        },
        {
            keyword: 'CHILDEDU',
            label: 'Children Education',
            category: 'cover',
            originalRate: coverRate('CHILDEDU_PREM'),
            modifiedRate: coverRate('CHILDEDU_PREM'),
            rateKey: 'CHILDEDU_RATE',
            premiumKeyword: 'CHILDEDU_PREM',
            originalPremium: getScalar(pr, 'CHILDEDU_PREM'),
            modifiedPremium: getScalar(pr, 'CHILDEDU_PREM'),
            isEditable: true,
            coverCode: 'CHILDEDU',
        },
        // Risk loadings
        {
            keyword: 'OCCUPATION_LOADING',
            label: 'Occupation Class Loading',
            category: 'risk',
            originalRate: getScalar(pr, 'OCCUPATION_LOADING_RATE'),
            modifiedRate: getScalar(pr, 'OCCUPATION_LOADING_RATE'),
            rateKey: 'OCCUPATION_LOADING_RATE',
            premiumKeyword: 'OCCUPATION_LOADING_PREM',
            originalPremium: getScalar(pr, 'OCCUPATION_LOADING_PREM'),
            modifiedPremium: getScalar(pr, 'OCCUPATION_LOADING_PREM'),
            isEditable: true,
        },
        {
            keyword: 'AGE_LOADING',
            label: 'Age Profile Loading',
            category: 'risk',
            originalRate: getScalar(pr, 'AGE_LOADING_RATE'),
            modifiedRate: getScalar(pr, 'AGE_LOADING_RATE'),
            rateKey: 'AGE_LOADING_RATE',
            premiumKeyword: 'AGE_LOADING_PREM',
            originalPremium: getScalar(pr, 'AGE_LOADING_PREM'),
            modifiedPremium: getScalar(pr, 'AGE_LOADING_PREM'),
            isEditable: true,
        },
        {
            keyword: 'GROUP_SIZE',
            label: 'Group Size Discount',
            category: 'risk',
            originalRate: getScalar(pr, 'GROUP_SIZE_RATE'),
            modifiedRate: getScalar(pr, 'GROUP_SIZE_RATE'),
            rateKey: 'GROUP_SIZE_RATE',
            premiumKeyword: 'GROUP_SIZE_PREM',
            originalPremium: getScalar(pr, 'GROUP_SIZE_PREM'),
            modifiedPremium: getScalar(pr, 'GROUP_SIZE_PREM'),
            isEditable: false,
        },
        {
            keyword: 'INDUSTRY',
            label: 'Industry Type Loading',
            category: 'risk',
            originalRate: getScalar(pr, 'INDUSTRY_RATE'),
            modifiedRate: getScalar(pr, 'INDUSTRY_RATE'),
            rateKey: 'INDUSTRY_RATE',
            premiumKeyword: 'INDUSTRY_PREM',
            originalPremium: getScalar(pr, 'INDUSTRY_PREM'),
            modifiedPremium: getScalar(pr, 'INDUSTRY_PREM'),
            isEditable: true,
        },
        {
            keyword: 'CLAIMS_EXPERIENCE',
            label: 'Claims Experience Loading',
            category: 'risk',
            originalRate: getScalar(pr, 'CLAIMS_EXPERIENCE_RATE'),
            modifiedRate: getScalar(pr, 'CLAIMS_EXPERIENCE_RATE'),
            rateKey: 'CLAIMS_EXPERIENCE_RATE',
            premiumKeyword: 'CLAIMS_EXPERIENCE_PREM',
            originalPremium: getScalar(pr, 'CLAIMS_EXPERIENCE_PREM'),
            modifiedPremium: getScalar(pr, 'CLAIMS_EXPERIENCE_PREM'),
            isEditable: true,
        },
        {
            keyword: 'FCL_LOADING',
            label: 'Free Cover Limit Loading',
            category: 'risk',
            originalRate: getScalar(pr, 'FCL_LOADING_RATE'),
            modifiedRate: getScalar(pr, 'FCL_LOADING_RATE'),
            rateKey: 'FCL_LOADING_RATE',
            premiumKeyword: 'FCL_LOADING_PREM',
            originalPremium: getScalar(pr, 'FCL_LOADING_PREM'),
            modifiedPremium: getScalar(pr, 'FCL_LOADING_PREM'),
            isEditable: true,
        },
        // Adjustment
        {
            keyword: 'ADDLOADDISC',
            label: 'Additional Load/Discount',
            category: 'adjustment',
            originalRate: getScalar(pr, 'ADDLOADDISC_RATE'),
            modifiedRate: getScalar(pr, 'ADDLOADDISC_RATE'),
            rateKey: 'ADDLOADDISC_RATE',
            premiumKeyword: 'ADDLOADDISC_PREM',
            originalPremium: getScalar(pr, 'ADDLOADDISC_PREM'),
            modifiedPremium: getScalar(pr, 'ADDLOADDISC_PREM'),
            isEditable: true,
        },
        // Commercials
        {
            keyword: 'BROKERAGE',
            label: 'Brokerage',
            category: 'commercial',
            originalRate: getScalar(pr, 'BROKERAGE_RATE'),
            modifiedRate: getScalar(pr, 'BROKERAGE_RATE'),
            rateKey: 'BROKERAGE_RATE',
            premiumKeyword: 'BROKERAGE_PREM',
            originalPremium: getScalar(pr, 'BROKERAGE_PREM'),
            modifiedPremium: getScalar(pr, 'BROKERAGE_PREM'),
            isEditable: true,
        },
        {
            keyword: 'REINSURANCE',
            label: 'Reinsurance Cost',
            category: 'commercial',
            originalRate: getScalar(pr, 'REINSURANCE_RATE'),
            modifiedRate: getScalar(pr, 'REINSURANCE_RATE'),
            rateKey: 'REINSURANCE_RATE',
            premiumKeyword: 'REINSURANCE_PREM',
            originalPremium: getScalar(pr, 'REINSURANCE_PREM'),
            modifiedPremium: getScalar(pr, 'REINSURANCE_PREM'),
            isEditable: true,
        },
        {
            keyword: 'ADMIN_EXPENSE',
            label: 'Admin Expense',
            category: 'commercial',
            originalRate: getScalar(pr, 'ADMIN_EXPENSE_RATE'),
            modifiedRate: getScalar(pr, 'ADMIN_EXPENSE_RATE'),
            rateKey: 'ADMIN_EXPENSE_RATE',
            premiumKeyword: 'ADMIN_EXPENSE_PREM',
            originalPremium: getScalar(pr, 'ADMIN_EXPENSE_PREM'),
            modifiedPremium: getScalar(pr, 'ADMIN_EXPENSE_PREM'),
            isEditable: true,
        },
        {
            keyword: 'PROFIT_MARGIN',
            label: 'Profit Margin',
            category: 'commercial',
            originalRate: getScalar(pr, 'PROFIT_MARGIN_RATE'),
            modifiedRate: getScalar(pr, 'PROFIT_MARGIN_RATE'),
            rateKey: 'PROFIT_MARGIN_RATE',
            premiumKeyword: 'PROFIT_MARGIN_PREM',
            originalPremium: getScalar(pr, 'PROFIT_MARGIN_PREM'),
            modifiedPremium: getScalar(pr, 'PROFIT_MARGIN_PREM'),
            isEditable: true,
        },
    ]
    // Filter out cover items with zero premium (disabled riders)
    return items
        .filter(
            (item) => item.category !== 'cover' || item.originalPremium !== 0
        )
        .map((item) => ({ ...item, rateRefKey: '0', premiumRefKey: '0' }))
}

const buildCoverPremiums = (
    companyKey: GTLDemoCompanyKey
): IGTLUWCoverPremiumItem[] => {
    const pr = buildOutputPR(COMPANY_OUTPUTS[companyKey])
    const flags = COMPANY_FLAGS[companyKey]
    const isEnabled = (code: string) =>
        flags.find((f) => f.code === `${code}_FLAG`)?.isEnabled ?? false

    const items: Omit<IGTLUWCoverPremiumItem, 'premiumRefKey'>[] = [
        {
            coverCode: 'BASEGTL',
            label: 'Base GTL Cover',
            originalPremium: getScalar(pr, 'BASEGTL_PREM'),
            modifiedPremium: getScalar(pr, 'BASEGTL_PREM'),
            premiumKey: 'BASEGTL_PREM',
            isEnabled: true,
            isEditable: false,
        },
        {
            coverCode: 'ADB',
            label: 'Accidental Death Benefit',
            originalPremium: getScalar(pr, 'ADB_PREM'),
            modifiedPremium: getScalar(pr, 'ADB_PREM'),
            premiumKey: 'ADB_PREM',
            isEnabled: isEnabled('ADB'),
            isEditable: true,
        },
        {
            coverCode: 'ATPD',
            label: 'Accidental Total & Permanent Disability',
            originalPremium: getScalar(pr, 'ATPD_PREM'),
            modifiedPremium: getScalar(pr, 'ATPD_PREM'),
            premiumKey: 'ATPD_PREM',
            isEnabled: isEnabled('ATPD'),
            isEditable: true,
        },
        {
            coverCode: 'CI',
            label: 'Critical Illness',
            originalPremium: getScalar(pr, 'CI_PREM'),
            modifiedPremium: getScalar(pr, 'CI_PREM'),
            premiumKey: 'CI_PREM',
            isEnabled: isEnabled('CI'),
            isEditable: true,
        },
        {
            coverCode: 'TI',
            label: 'Terminal Illness',
            originalPremium: getScalar(pr, 'TI_PREM'),
            modifiedPremium: getScalar(pr, 'TI_PREM'),
            premiumKey: 'TI_PREM',
            isEnabled: isEnabled('TI'),
            isEditable: true,
        },
        {
            coverCode: 'WOP',
            label: 'Waiver of Premium',
            originalPremium: getScalar(pr, 'WOP_PREM'),
            modifiedPremium: getScalar(pr, 'WOP_PREM'),
            premiumKey: 'WOP_PREM',
            isEnabled: isEnabled('WOP'),
            isEditable: true,
        },
        {
            coverCode: 'SPOUSECOVER',
            label: 'Spouse Cover',
            originalPremium: getScalar(pr, 'SPOUSECOVER_PREM'),
            modifiedPremium: getScalar(pr, 'SPOUSECOVER_PREM'),
            premiumKey: 'SPOUSECOVER_PREM',
            isEnabled: isEnabled('SPOUSECOVER'),
            isEditable: true,
        },
        {
            coverCode: 'CHILDEDU',
            label: 'Children Education Benefit',
            originalPremium: getScalar(pr, 'CHILDEDU_PREM'),
            modifiedPremium: getScalar(pr, 'CHILDEDU_PREM'),
            premiumKey: 'CHILDEDU_PREM',
            isEnabled: isEnabled('CHILDEDU'),
            isEditable: true,
        },
    ]
    return items.map((item) => ({ ...item, premiumRefKey: '0' }))
}

const buildCoverRateGroups = (
    companyKey: GTLDemoCompanyKey
): IGTLUWCoverRateGroup[] => {
    const output = COMPANY_OUTPUTS[companyKey]
    const flags = COMPANY_FLAGS[companyKey]
    const isEnabled = (code: string) =>
        flags.find((f) => f.code === `${code}_FLAG`)?.isEnabled ?? false
    const baseRate = output.BASE_RATE_PER_MILLE

    const groups: IGTLUWCoverRateGroup[] = [
        {
            coverCode: 'BASEGTL',
            label: 'Base GTL Cover',
            isEnabled: true,
            rateShape: 'dimensional',
            rateEntries: [
                {
                    compositeKey: '18-25',
                    rateKeyword: 'MORTALITY_18_25',
                    dimensions: { fromAge: '18', toAge: '25' },
                    value: output.MORTALITY_18_25,
                    modifiedValue: output.MORTALITY_18_25,
                    isEditable: false,
                },
                {
                    compositeKey: '26-35',
                    rateKeyword: 'MORTALITY_26_35',
                    dimensions: { fromAge: '26', toAge: '35' },
                    value: output.MORTALITY_26_35,
                    modifiedValue: output.MORTALITY_26_35,
                    isEditable: false,
                },
                {
                    compositeKey: '36-45',
                    rateKeyword: 'MORTALITY_36_45',
                    dimensions: { fromAge: '36', toAge: '45' },
                    value: output.MORTALITY_36_45,
                    modifiedValue: output.MORTALITY_36_45,
                    isEditable: false,
                },
                {
                    compositeKey: '46-55',
                    rateKeyword: 'MORTALITY_46_55',
                    dimensions: { fromAge: '46', toAge: '55' },
                    value: output.MORTALITY_46_55,
                    modifiedValue: output.MORTALITY_46_55,
                    isEditable: false,
                },
                {
                    compositeKey: '56-60',
                    rateKeyword: 'MORTALITY_56_60',
                    dimensions: { fromAge: '56', toAge: '60' },
                    value: output.MORTALITY_56_60,
                    modifiedValue: output.MORTALITY_56_60,
                    isEditable: false,
                },
                {
                    compositeKey: '61-65',
                    rateKeyword: 'MORTALITY_61_65',
                    dimensions: { fromAge: '61', toAge: '65' },
                    value: output.MORTALITY_61_65,
                    modifiedValue: output.MORTALITY_61_65,
                    isEditable: false,
                },
            ],
            rateKeywords: [
                'MORTALITY_18_25',
                'MORTALITY_26_35',
                'MORTALITY_36_45',
                'MORTALITY_46_55',
                'MORTALITY_56_60',
                'MORTALITY_61_65',
            ],
            originalPremium: output.BASEGTL_PREM,
            premium: output.BASEGTL_PREM,
            premiumKeyword: 'BASEGTL_PREM',
            isEditable: false,
        },
    ]

    if (isEnabled('ADB')) {
        groups.push({
            coverCode: 'ADB',
            label: 'Accidental Death Benefit',
            isEnabled: true,
            rateShape: 'scalar',
            rateEntries: [
                {
                    compositeKey: 'ADB_RATE',
                    rateKeyword: 'ADB_RATE',
                    dimensions: {},
                    value: baseRate * 0.2,
                    modifiedValue: baseRate * 0.2,
                    isEditable: true,
                },
            ],
            rateKeywords: ['ADB_RATE'],
            originalPremium: output.ADB_PREM,
            premium: output.ADB_PREM,
            premiumKeyword: 'ADB_PREM',
            isEditable: true,
        })
    }

    if (isEnabled('ATPD')) {
        groups.push({
            coverCode: 'ATPD',
            label: 'Accidental Total & Permanent Disability',
            isEnabled: true,
            rateShape: 'scalar',
            rateEntries: [
                {
                    compositeKey: 'ATPD_RATE',
                    rateKeyword: 'ATPD_RATE',
                    dimensions: {},
                    value: baseRate * 0.1,
                    modifiedValue: baseRate * 0.1,
                    isEditable: true,
                },
            ],
            rateKeywords: ['ATPD_RATE'],
            originalPremium: output.ATPD_PREM,
            premium: output.ATPD_PREM,
            premiumKeyword: 'ATPD_PREM',
            isEditable: true,
        })
    }

    if (isEnabled('CI')) {
        groups.push({
            coverCode: 'CI',
            label: 'Critical Illness',
            isEnabled: true,
            rateShape: 'scalar',
            rateEntries: [
                {
                    compositeKey: 'CI_RATE',
                    rateKeyword: 'CI_RATE',
                    dimensions: {},
                    value: baseRate * 0.15,
                    modifiedValue: baseRate * 0.15,
                    isEditable: true,
                },
            ],
            rateKeywords: ['CI_RATE'],
            originalPremium: output.CI_PREM,
            premium: output.CI_PREM,
            premiumKeyword: 'CI_PREM',
            isEditable: true,
        })
    }

    if (isEnabled('TI')) {
        groups.push({
            coverCode: 'TI',
            label: 'Terminal Illness',
            isEnabled: true,
            rateShape: 'scalar',
            rateEntries: [
                {
                    compositeKey: 'TI_RATE',
                    rateKeyword: 'TI_RATE',
                    dimensions: {},
                    value: baseRate * 0.05,
                    modifiedValue: baseRate * 0.05,
                    isEditable: true,
                },
            ],
            rateKeywords: ['TI_RATE'],
            originalPremium: output.TI_PREM,
            premium: output.TI_PREM,
            premiumKeyword: 'TI_PREM',
            isEditable: true,
        })
    }

    if (isEnabled('WOP')) {
        groups.push({
            coverCode: 'WOP',
            label: 'Waiver of Premium',
            isEnabled: true,
            rateShape: 'scalar',
            rateEntries: [
                {
                    compositeKey: 'WOP_RATE',
                    rateKeyword: 'WOP_RATE',
                    dimensions: {},
                    value: baseRate * 0.025,
                    modifiedValue: baseRate * 0.025,
                    isEditable: true,
                },
            ],
            rateKeywords: ['WOP_RATE'],
            originalPremium: output.WOP_PREM,
            premium: output.WOP_PREM,
            premiumKeyword: 'WOP_PREM',
            isEditable: true,
        })
    }

    if (isEnabled('SPOUSECOVER')) {
        groups.push({
            coverCode: 'SPOUSECOVER',
            label: 'Spouse Cover',
            isEnabled: true,
            rateShape: 'scalar',
            rateEntries: [
                {
                    compositeKey: 'SPOUSECOVER_RATE',
                    rateKeyword: 'SPOUSECOVER_RATE',
                    dimensions: {},
                    value: baseRate * 0.07,
                    modifiedValue: baseRate * 0.07,
                    isEditable: true,
                },
            ],
            rateKeywords: ['SPOUSECOVER_RATE'],
            originalPremium: output.SPOUSECOVER_PREM,
            premium: output.SPOUSECOVER_PREM,
            premiumKeyword: 'SPOUSECOVER_PREM',
            isEditable: true,
        })
    }

    if (isEnabled('CHILDEDU')) {
        groups.push({
            coverCode: 'CHILDEDU',
            label: 'Children Education Benefit',
            isEnabled: true,
            rateShape: 'scalar',
            rateEntries: [
                {
                    compositeKey: 'CHILDEDU_RATE',
                    rateKeyword: 'CHILDEDU_RATE',
                    dimensions: {},
                    value: baseRate * 0.04,
                    modifiedValue: baseRate * 0.04,
                    isEditable: true,
                },
            ],
            rateKeywords: ['CHILDEDU_RATE'],
            originalPremium: output.CHILDEDU_PREM,
            premium: output.CHILDEDU_PREM,
            premiumKeyword: 'CHILDEDU_PREM',
            isEditable: true,
        })
    }

    return groups
}

const buildPremiumPipeline = (
    companyKey: GTLDemoCompanyKey
): IGTLUWPremiumPipelineStep[] => {
    const output = COMPANY_OUTPUTS[companyKey]
    const flags = COMPANY_FLAGS[companyKey]
    const isEnabled = (code: string) =>
        flags.find((f) => f.code === `${code}_FLAG`)?.isEnabled ?? false

    const steps: IGTLUWPremiumPipelineStep[] = [
        {
            keyword: 'BASIC_PREM',
            label: 'Base Premium (Mortality)',
            amount: output.BASIC_PREM,
            isSubtotal: false,
            indent: 0,
        },
        {
            keyword: 'OCCUPATION_LOADING_PREM',
            label: '+ Occupation Loading',
            amount: output.OCCUPATION_LOADING_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'AGE_LOADING_PREM',
            label: '+ Age Loading',
            amount: output.AGE_LOADING_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'GROUP_SIZE_PREM',
            label: '- Group Size Discount',
            amount: output.GROUP_SIZE_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'INDUSTRY_PREM',
            label: '+ Industry Loading',
            amount: output.INDUSTRY_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'CLAIMS_EXPERIENCE_PREM',
            label: '+ Claims Experience',
            amount: output.CLAIMS_EXPERIENCE_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'FCL_LOADING_PREM',
            label: '+ FCL Loading',
            amount: output.FCL_LOADING_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'RISK_PREM',
            label: 'Risk Premium',
            amount: output.RISK_PREM,
            isSubtotal: true,
            indent: 0,
        },
    ]

    // Add addon premiums only for enabled riders
    if (isEnabled('ADB'))
        steps.push({
            keyword: 'ADB_PREM',
            label: '+ ADB Rider',
            amount: output.ADB_PREM,
            isSubtotal: false,
            indent: 1,
        })
    if (isEnabled('ATPD'))
        steps.push({
            keyword: 'ATPD_PREM',
            label: '+ ATPD Rider',
            amount: output.ATPD_PREM,
            isSubtotal: false,
            indent: 1,
        })
    if (isEnabled('CI'))
        steps.push({
            keyword: 'CI_PREM',
            label: '+ CI Rider',
            amount: output.CI_PREM,
            isSubtotal: false,
            indent: 1,
        })
    if (isEnabled('TI'))
        steps.push({
            keyword: 'TI_PREM',
            label: '+ TI Rider',
            amount: output.TI_PREM,
            isSubtotal: false,
            indent: 1,
        })
    if (isEnabled('WOP'))
        steps.push({
            keyword: 'WOP_PREM',
            label: '+ WOP Rider',
            amount: output.WOP_PREM,
            isSubtotal: false,
            indent: 1,
        })
    if (isEnabled('SPOUSECOVER'))
        steps.push({
            keyword: 'SPOUSECOVER_PREM',
            label: '+ Spouse Cover',
            amount: output.SPOUSECOVER_PREM,
            isSubtotal: false,
            indent: 1,
        })
    if (isEnabled('CHILDEDU'))
        steps.push({
            keyword: 'CHILDEDU_PREM',
            label: '+ Child Education',
            amount: output.CHILDEDU_PREM,
            isSubtotal: false,
            indent: 1,
        })

    steps.push(
        {
            keyword: 'ADDON_TOTAL_PREM',
            label: 'Total Rider Premium',
            amount: output.ADDON_TOTAL_PREM,
            isSubtotal: true,
            indent: 0,
        },
        {
            keyword: 'BROKERAGE_PREM',
            label: '+ Brokerage',
            amount: output.BROKERAGE_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'REINSURANCE_PREM',
            label: '+ Reinsurance',
            amount: output.REINSURANCE_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'ADMIN_EXPENSE_PREM',
            label: '+ Admin Expense',
            amount: output.ADMIN_EXPENSE_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'PROFIT_MARGIN_PREM',
            label: '+ Profit Margin',
            amount: output.PROFIT_MARGIN_PREM,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'GROSS_PREM',
            label: 'Gross Premium (excl. GST)',
            amount: output.GROSS_PREM,
            isSubtotal: true,
            indent: 0,
        },
        {
            keyword: 'GST',
            label: '+ GST @ 18%',
            amount: output.GST,
            isSubtotal: false,
            indent: 1,
        },
        {
            keyword: 'PREMIUM_WITH_TAX',
            label: 'Total Premium (incl. GST)',
            amount: output.PREMIUM_WITH_TAX,
            isSubtotal: true,
            indent: 0,
        }
    )

    return steps
}

const buildMethodPremiums = (
    companyKey: GTLDemoCompanyKey
): IGTLUWMethodPremium[] => {
    const output = COMPANY_OUTPUTS[companyKey]
    const profile = GTL_DEMO_COMPANIES[companyKey]
    const totalLives = profile.lives

    const rpm = output.RATEPERMILLE_PREM_EXCL_GST
    const abr = output.AGEBANDRATING_PREM_EXCL_GST
    const exp = output.EXPERIENCERATING_PREM_EXCL_GST
    const occ = output.OCCUPATIONRATING_PREM_EXCL_GST

    return [
        {
            method: 'RATEPERMILLE',
            label: 'Rate per Mille',
            premiumExclGST: rpm,
            originalPremiumExclGST: rpm,
            premiumKeyword: 'RATEPERMILLE_PREM_EXCL_GST',
            perLifeCost: totalLives > 0 ? rpm / totalLives : 0,
            isAvailable: rpm > 0,
            riskBase: output.RISK_PREM,
            originalRiskBase: output.RISK_PREM,
            riskBaseKeyword: 'RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
        {
            method: 'AGEBANDRATING',
            label: 'Age Band Rating',
            premiumExclGST: abr,
            originalPremiumExclGST: abr,
            premiumKeyword: 'AGEBANDRATING_PREM_EXCL_GST',
            perLifeCost: totalLives > 0 ? abr / totalLives : 0,
            isAvailable: abr > 0,
            riskBase: 0,
            originalRiskBase: 0,
            riskBaseKeyword: 'AGEBANDRATING_RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
        {
            method: 'EXPERIENCERATING',
            label: 'Experience Rating',
            premiumExclGST: exp,
            originalPremiumExclGST: exp,
            premiumKeyword: 'EXPERIENCERATING_PREM_EXCL_GST',
            perLifeCost: totalLives > 0 ? exp / totalLives : 0,
            isAvailable: exp > 0,
            riskBase: 0,
            originalRiskBase: 0,
            riskBaseKeyword: 'EXPERIENCERATING_RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
        {
            method: 'OCCUPATIONRATING',
            label: 'Occupation Rating',
            premiumExclGST: occ,
            originalPremiumExclGST: occ,
            premiumKeyword: 'OCCUPATIONRATING_PREM_EXCL_GST',
            perLifeCost: totalLives > 0 ? occ / totalLives : 0,
            isAvailable: occ > 0,
            riskBase: 0,
            originalRiskBase: 0,
            riskBaseKeyword: 'OCCUPATIONRATING_RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
    ]
}

const buildBlending = (companyKey: GTLDemoCompanyKey): IGTLUWBlendingConfig => {
    const output = COMPANY_OUTPUTS[companyKey]
    return {
        isBlendingEnabled: false,
        weights: {
            RATEPERMILLE: 100,
            AGEBANDRATING: 0,
            EXPERIENCERATING: 0,
            OCCUPATIONRATING: 0,
        },
        blendedPremiumExclGST: output.RATEPERMILLE_PREM_EXCL_GST,
    }
}

// =============================================================================
// Quotation ID Map
// =============================================================================

const QUOTATION_IDS: Record<
    GTLDemoCompanyKey,
    { quotationId: string; quotationGroupId: string }
> = {
    nexusTech: {
        quotationId: 'Q000000009201',
        quotationGroupId: 'QG000000002145',
    },
    bharatHeavy: {
        quotationId: 'Q000000009202',
        quotationGroupId: 'QG000000002146',
    },
    samridhiFinancial: {
        quotationId: 'Q000000009203',
        quotationGroupId: 'QG000000002147',
    },
    pinnacleInfra: {
        quotationId: 'Q000000009204',
        quotationGroupId: 'QG000000002148',
    },
}

// =============================================================================
// Public API — Full UW Review State
// =============================================================================

/**
 * Returns the complete UW review state for a given company.
 * Pass a valid GTLDemoCompanyKey to get company-specific data.
 */
export const getGTLDemoUWData = (companyKey: string): IGTLUWReviewState => {
    const key = (
        companyKey in GTL_DEMO_COMPANIES ? companyKey : 'nexusTech'
    ) as GTLDemoCompanyKey
    const ids = QUOTATION_IDS[key]
    const profile = GTL_DEMO_COMPANIES[key]
    const flags = COMPANY_FLAGS[key]

    return {
        quoteData: buildQuoteData(key, ids.quotationId, ids.quotationGroupId),
        loadings: buildLoadings(key),
        coverPremiums: buildCoverPremiums(key),
        coverRateGroups: buildCoverRateGroups(key),
        premiumPipeline: buildPremiumPipeline(key),
        methodPremiums: buildMethodPremiums(key),
        blending: buildBlending(key),
        limitOverrides: [],
        limits: buildLimits(profile, flags),
        isRecalculating: false,
        isDirty: false,
        remarks: '',
    }
}

// =============================================================================
// Backward-Compatible Exports (used by existing code)
// =============================================================================

export const getUWDemoQuoteData = (
    profileIndex: number = 0
): IGTLUWQuoteData => {
    const keys: GTLDemoCompanyKey[] = [
        'nexusTech',
        'bharatHeavy',
        'samridhiFinancial',
        'pinnacleInfra',
    ]
    const key = keys[profileIndex % keys.length]
    const ids = QUOTATION_IDS[key]
    return buildQuoteData(key, ids.quotationId, ids.quotationGroupId)
}

export const getUWDemoLoadings = (
    profileIndex: number = 0
): IGTLUWLoadingItem[] => {
    const keys: GTLDemoCompanyKey[] = [
        'nexusTech',
        'bharatHeavy',
        'samridhiFinancial',
        'pinnacleInfra',
    ]
    return buildLoadings(keys[profileIndex % keys.length])
}

export const getUWDemoCoverPremiums = (
    profileIndex: number = 0
): IGTLUWCoverPremiumItem[] => {
    const keys: GTLDemoCompanyKey[] = [
        'nexusTech',
        'bharatHeavy',
        'samridhiFinancial',
        'pinnacleInfra',
    ]
    return buildCoverPremiums(keys[profileIndex % keys.length])
}

export const getUWDemoMethodPremiums = (
    profileIndex: number = 0
): IGTLUWMethodPremium[] => {
    const keys: GTLDemoCompanyKey[] = [
        'nexusTech',
        'bharatHeavy',
        'samridhiFinancial',
        'pinnacleInfra',
    ]
    return buildMethodPremiums(keys[profileIndex % keys.length])
}

export const getUWDemoBlending = (
    profileIndex: number = 0
): IGTLUWBlendingConfig => {
    const keys: GTLDemoCompanyKey[] = [
        'nexusTech',
        'bharatHeavy',
        'samridhiFinancial',
        'pinnacleInfra',
    ]
    return buildBlending(keys[profileIndex % keys.length])
}

export const getUWDemoLimits = (
    profileIndex: number = 0
): IGTLUWLimitItem[] => {
    const keys: GTLDemoCompanyKey[] = [
        'nexusTech',
        'bharatHeavy',
        'samridhiFinancial',
        'pinnacleInfra',
    ]
    const key = keys[profileIndex % keys.length]
    return buildLimits(GTL_DEMO_COMPANIES[key], COMPANY_FLAGS[key])
}

export const getUWDemoGSTRate = (): number => 0.18

/** Get available company profiles for demo mode */
export const getCompanyProfiles = (): IGTLDemoCompanyProfile[] =>
    Object.values(GTL_DEMO_COMPANIES)

/** Get company profile by index */
export const getCompanyProfile = (index: number): IGTLDemoCompanyProfile => {
    const keys: GTLDemoCompanyKey[] = [
        'nexusTech',
        'bharatHeavy',
        'samridhiFinancial',
        'pinnacleInfra',
    ]
    return GTL_DEMO_COMPANIES[keys[index % keys.length]]
}

// =============================================================================
// Additional Data Accessors (claims, experience, STP)
// =============================================================================

/** Get claims history data for a company (empty for new business) */
export const getGTLDemoClaimsHistory = (
    companyKey: string
): IClaimsHistoryEntry[] => {
    const key = (
        companyKey in COMPANY_CLAIMS ? companyKey : 'nexusTech'
    ) as GTLDemoCompanyKey
    return COMPANY_CLAIMS[key]
}

/** Get experience rating metrics for a company */
export const getGTLDemoExperienceMetrics = (
    companyKey: string
): IExperienceRatingMetrics => {
    const key = (
        companyKey in GTL_DEMO_COMPANIES ? companyKey : 'nexusTech'
    ) as GTLDemoCompanyKey
    return buildExperienceMetrics(GTL_DEMO_COMPANIES[key], COMPANY_OUTPUTS[key])
}

/** Get STP rule evaluation results for a company */
export const getGTLDemoSTPRules = (companyKey: string): ISTPRuleResult[] => {
    const key = (
        companyKey in GTL_DEMO_COMPANIES ? companyKey : 'nexusTech'
    ) as GTLDemoCompanyKey
    return buildSTPRules(GTL_DEMO_COMPANIES[key], COMPANY_OUTPUTS[key])
}

/** Get FCL data for a company */
export const getGTLDemoFCLData = (
    companyKey: string
): {
    freeCoverLimit: number
    aboveFCLLives: number
    aboveFCLSA: number
    totalLives: number
    pctAboveFCL: number
} => {
    const key = (
        companyKey in GTL_DEMO_COMPANIES ? companyKey : 'nexusTech'
    ) as GTLDemoCompanyKey
    const output = COMPANY_OUTPUTS[key]
    const profile = GTL_DEMO_COMPANIES[key]
    const aboveFCL = output.ABOVE_FCL_LIVES ?? 0
    return {
        freeCoverLimit: profile.freeCoverLimit,
        aboveFCLLives: aboveFCL,
        aboveFCLSA: output.ABOVE_FCL_SA ?? 0,
        totalLives: profile.lives,
        pctAboveFCL: profile.lives > 0 ? (aboveFCL / profile.lives) * 100 : 0,
    }
}

// Re-export types for consumers
export type {
    IGTLDemoCompanyProfile,
    IClaimsHistoryEntry,
    IExperienceRatingMetrics,
    ISTPRuleResult,
}
