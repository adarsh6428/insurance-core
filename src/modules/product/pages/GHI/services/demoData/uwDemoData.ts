// =============================================================================
// UW Review Panel — Demo Data
// Parsed from GetQuoteInfoReqResp response for quotation Q000000007694
// =============================================================================

import type {
    IUWQuoteData,
    IUWLoadingItem,
    IUWCoverPremiumItem,
    IUWMethodPremium,
    IUWBlendingConfig,
    IUWLimitItem,
    IUWDemographyRow,
    IUWCoverageFlag,
} from '../../types/ghiUW.types'

// =============================================================================
// Helper — extract scalar value from output map (keyed by "0")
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

// =============================================================================
// Output Values (PR section) — extracted from demo response
// =============================================================================

const OUTPUT_PR: Record<string, Record<string, unknown>> = {
    GST_RATE: { '0': 0.18 },
    GST: { '0': 1340023.1438644158 },
    BASIC_PREM: { '0': 2136071.0023649083 },
    PREM_CALC: { '0': 1721431.4632191923 },
    FINAL_PREM: { '0': 7444573.0214689765 },
    GROSS_PREM: { '0': 7444573.0214689765 },
    PREMIUM_WITH_TAX: { '0': 8784596.16 },
    TOTAL_PREM_BEFORE_TAX: { '0': 7444573.0214689765 },
    RISK_PREM: { '0': 6141772.742711905 },
    ADDONCOVER_PREM: { '0': 3194974.7194828787 },

    // --- Rates ---
    PED_RATE: { '0': 0.2 },
    INDUSTRYTYPE_RATE: { '0': 0.05 },
    LOCATION_RATE: { '0': -0.05 },
    DOMICILIARY_RATE: { '0': 0.05 },
    NETWORK_TYPE_RATE: { '0': -0.05 },
    RISK_RATIONALIZATION_RATE: { '0': 0.15 },
    NON_PAYABLE_EXPENSE_RATE: { '0': 0.15 },
    INITIAL_WAIT_PRD_APPL_RATE: { '0': -0.025 },
    SPECIFIC_DISEASE_WAIT_PRD_RATE: { '0': -0.05 },
    BROKERAGE_RATE: { '0': 0.065 },
    TPA_RATE: { '0': 0.035 },
    OPEN_PROFIT_MARGIN_RATE: { '0': 0.075 },
    ADDLOADDISC_RATE: { '0': 0.0 },
    FLOATER_RATE: { '0': -0.1 },

    // --- Premiums ---
    PED_PREM: { '0': 344286.2926438385 },
    INDUSTRYTYPE_PREM: { '0': 86071.57316095963 },
    LOCATION_PREM: { '0': -131842.1128285921 },
    GROUPSIZE_PREM: { '0': 154928.83168972732 },
    DOMICILIARY_PREM: { '0': 86071.57316095963 },
    NETWORK_TYPE_PREM: { '0': -86071.57316095963 },
    RISK_RATIONALIZATION_PREM: { '0': 395526.3384857763 },
    NON_PAYABLE_EXPENSE_PREM: { '0': 258214.71948287883 },
    INITIAL_WAIT_PRD_APPL_PREM: { '0': -43035.78658047981 },
    SPECIFIC_DISEASE_WAIT_PRD_PREM: { '0': -86071.57316095963 },
    BROKERAGE_PREM: { '0': 483897.2463954835 },
    TPA_PREM: { '0': 260560.0557514142 },
    OPEN_PROFIT_MARGIN_PREM: { '0': 558342.9766101732 },
    ADDLOADDISC_PREM: { '0': 0.0 },

    // --- Cover Premiums ---
    COPAY_PREM: { '0': -159441.11112640842 },
    ROOMRENT_PREM: { '0': 100705.94599007964 },
    PREHOSP_PREM: { '0': 30333.751384968986 },
    POSTHOSP_PREM: { '0': 30333.751384968986 },
    MATEXP_PREM: { '0': 136541.40000000002 },
    OPD_PREM: { '0': 1960950.0 },
    AMBULANCE_PREM: { '0': 99690.0 },
    AYUSH_PREM: { '0': 9821.490139764126 },
    ANIMALBITE_PREM: { '0': 63600.0 },
    NEWBORNCVR_PREM: { '0': 129107.35974143942 },
    ORGANDONOR_PREM: { '0': 860.7157316095962 },
    SIREFILL_PREM: { '0': 688.5725852876769 },
    SUBFLOATER_PREM: { '0': 1074457.416918149 },
    WELLNESS_PREM: { '0': 397500.0 },
    AILMENTSUBLIMIT_PREM: { '0': 0 },
    ADDLACCSI_PREM: { '0': 4303.578658047981 },
    ADDLCISI_PREM: { '0': 344.28629264383846 },
    HORMONREPLACEMENT_PREM: { '0': 175994.0 },
    ASSISTIVE_REPRODTREAT_PREM: { '0': 17520.0 },

    // --- Method Premiums ---
    PORTFOLIO_PREM_EXCL_GST: { '0': 7444573.0214689765 },
    BURN_PREM_EXCL_GST: { '0': 481818.1818181818 },
    PERLIFE_PREM_EXCL_GST: { '0': 0.0 },

    // --- Other ---
    ANNUALIZED_CLAIMS: { '0': 0.0 },
    CLAIMS_WITH_IBNR: { '0': 0.0 },
    HC_PREM: { '0': 397500.0 },
    RC_PREM: { '0': 86071.57316095963 },
    RC_RATE: { '0': 0.05 },
    TOTAL_LIVES_FOR_RENEWAL: { '0': 530 },
}

// =============================================================================
// Coverage Flags
// =============================================================================

const COVERAGE_FLAGS: IUWCoverageFlag[] = [
    { code: 'COPAY_FLAG', label: 'Copay', isEnabled: true },
    { code: 'ROOMRENT_FLAG', label: 'Room Rent', isEnabled: true },
    { code: 'PREHOSP_FLAG', label: 'Pre-Hospitalization', isEnabled: true },
    { code: 'POSTHOSP_FLAG', label: 'Post-Hospitalization', isEnabled: true },
    { code: 'MATEXP_FLAG', label: 'Maternity', isEnabled: true },
    { code: 'OPD_FLAG', label: 'OPD', isEnabled: false },
    { code: 'AMBULANCE_FLAG', label: 'Ambulance', isEnabled: true },
    { code: 'AYUSH_FLAG', label: 'Ayush', isEnabled: false },
    { code: 'ANIMALBITE_FLAG', label: 'Animal Bite', isEnabled: true },
    { code: 'NEWBORN_FLAG', label: 'Newborn Cover', isEnabled: true },
    { code: 'ORGANDONOR_FLAG', label: 'Organ Donor', isEnabled: true },
    { code: 'SIREFILL_FLAG', label: 'SI Refill', isEnabled: true },
    { code: 'SUBFLOATER_FLAG', label: 'Sub-Floater', isEnabled: true },
    { code: 'WELLNESS_FLAG', label: 'Wellness', isEnabled: true },
    { code: 'FLOATER_FLAG', label: 'Floater', isEnabled: false },
    { code: 'DOMICILIARY_FLAG', label: 'Domiciliary', isEnabled: true },
    { code: 'NONPAYEXP_FLAG', label: 'Non-Payable Expense', isEnabled: true },
    { code: 'NETWORKPPO_FLAG', label: 'Network PPO', isEnabled: true },
    { code: 'DENTAL_FLAG', label: 'Dental', isEnabled: false },
    { code: 'VISION_FLAG', label: 'Vision', isEnabled: false },
    {
        code: 'ADDACCIDENTCOVER_FLAG',
        label: 'Accidental Cover',
        isEnabled: true,
    },
    { code: 'ADDCICOVER_FLAG', label: 'Critical Illness', isEnabled: true },
    {
        code: 'AILMENTSUBLIMIT_FLAG',
        label: 'Ailment Sublimit',
        isEnabled: true,
    },
    {
        code: 'CATARACTSUBLIMIT_FLAG',
        label: 'Cataract Sublimit',
        isEnabled: true,
    },
    { code: 'CORPBUFFER_FLAG', label: 'Corporate Buffer', isEnabled: true },
    { code: 'SURROGACY_FLAG', label: 'Surrogacy', isEnabled: true },
    {
        code: 'HORMONREPLACEMENT_FLAG',
        label: 'Hormone Replacement',
        isEnabled: true,
    },
    {
        code: 'REPRODTREAT_FLAG',
        label: 'Reproductive Treatment',
        isEnabled: true,
    },
    { code: 'MATPRENATAL_FLAG', label: 'Maternity Pre-Natal', isEnabled: true },
    { code: 'WAITINITIAL_FLAG', label: 'Initial Wait Period', isEnabled: true },
    {
        code: 'WAITSPECDIS_FLAG',
        label: 'Specific Disease Wait',
        isEnabled: true,
    },
    {
        code: 'WAITPED_FLAG',
        label: 'Pre-Existing Disease Wait',
        isEnabled: true,
    },
    { code: 'HEALTHCHK_FLAG', label: 'Health Checkup', isEnabled: true },
]

// =============================================================================
// Demography
// =============================================================================

const DEMOGRAPHY: IUWDemographyRow[] = [
    { si: 200000, fromAge: 0, toAge: 18, count: 53 },
    { si: 200000, fromAge: 19, toAge: 35, count: 37 },
    { si: 200000, fromAge: 36, toAge: 45, count: 39 },
    { si: 200000, fromAge: 46, toAge: 55, count: 31 },
    { si: 200000, fromAge: 56, toAge: 60, count: 99 },
    { si: 200000, fromAge: 61, toAge: 65, count: 30 },
    { si: 200000, fromAge: 66, toAge: 70, count: 2 },
    { si: 500000, fromAge: 0, toAge: 18, count: 47 },
    { si: 500000, fromAge: 19, toAge: 35, count: 27 },
    { si: 500000, fromAge: 36, toAge: 45, count: 33 },
    { si: 500000, fromAge: 46, toAge: 55, count: 23 },
    { si: 500000, fromAge: 56, toAge: 60, count: 81 },
    { si: 500000, fromAge: 61, toAge: 65, count: 28 },
]

// =============================================================================
// Limits Data
// =============================================================================

const LIMITS: IUWLimitItem[] = [
    {
        coverCode: 'ROOMRENT',
        coverLabel: 'Room Rent',
        limitType: ['PCTOFSI'],
        variability: 'ROOMTYPE',
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_ROOMRENT_PCTOFSI',
                        label: 'Normal (% of SI)',
                        value: 0.01,
                        originalValue: 0.01,
                    },
                    {
                        key: 'LIM_ROOMRENT_PCTOFSI_ICU',
                        label: 'ICU (% of SI)',
                        value: 0.02,
                        originalValue: 0.02,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'ALL' },
                ],
            },
            {
                ruleIndex: 1,
                fields: [
                    {
                        key: 'LIM_ROOMRENT_PCTOFSI',
                        label: 'Normal (% of SI)',
                        value: 0.02,
                        originalValue: 0.02,
                    },
                    {
                        key: 'LIM_ROOMRENT_PCTOFSI_ICU',
                        label: 'ICU (% of SI)',
                        value: 0.04,
                        originalValue: 0.04,
                    },
                ],
                applicability: [
                    { si: 500000, revisedSI: 500000, relationship: 'ALL' },
                ],
            },
        ],
    },
    {
        coverCode: 'COPAY',
        coverLabel: 'Copay',
        limitType: ['PERCENT'],
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_COPAY_PERCENT',
                        label: 'Copay %',
                        value: 0.05,
                        originalValue: 0.05,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'SELF' },
                    { si: 500000, revisedSI: 500000, relationship: 'SELF' },
                ],
            },
            {
                ruleIndex: 1,
                fields: [
                    {
                        key: 'LIM_COPAY_PERCENT',
                        label: 'Copay %',
                        value: 0.1,
                        originalValue: 0.1,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'SPOUSE' },
                    { si: 500000, revisedSI: 500000, relationship: 'SPOUSE' },
                ],
            },
            {
                ruleIndex: 2,
                fields: [
                    {
                        key: 'LIM_COPAY_PERCENT',
                        label: 'Copay %',
                        value: 0.1,
                        originalValue: 0.1,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 100000, relationship: 'PARENT' },
                    { si: 500000, revisedSI: 250000, relationship: 'PARENT' },
                ],
            },
            {
                ruleIndex: 3,
                fields: [
                    {
                        key: 'LIM_COPAY_PERCENT',
                        label: 'Copay %',
                        value: 0.1,
                        originalValue: 0.1,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'CHILD' },
                    { si: 500000, revisedSI: 500000, relationship: 'CHILD' },
                ],
            },
        ],
    },
    {
        coverCode: 'PREHOSP',
        coverLabel: 'Pre-Hospitalization',
        limitType: ['NODAYS'],
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_PREHOSP_NODAYS',
                        label: 'No. of Days',
                        value: '30',
                        originalValue: '30',
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'SELF' },
                    { si: 500000, revisedSI: 500000, relationship: 'SELF' },
                ],
            },
            {
                ruleIndex: 1,
                fields: [
                    {
                        key: 'LIM_PREHOSP_NODAYS',
                        label: 'No. of Days',
                        value: '30',
                        originalValue: '30',
                    },
                    {
                        key: 'LIM_PREHOSP_FLATAMT',
                        label: 'Flat Amount',
                        value: 4000,
                        originalValue: 4000,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'SPOUSE' },
                    { si: 500000, revisedSI: 500000, relationship: 'SPOUSE' },
                    { si: 200000, revisedSI: 200000, relationship: 'CHILD' },
                    { si: 500000, revisedSI: 500000, relationship: 'CHILD' },
                    { si: 200000, revisedSI: 100000, relationship: 'PARENT' },
                    { si: 500000, revisedSI: 250000, relationship: 'PARENT' },
                ],
            },
        ],
    },
    {
        coverCode: 'POSTHOSP',
        coverLabel: 'Post-Hospitalization',
        limitType: ['NODAYS'],
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_POSTHOSP_NODAYS',
                        label: 'No. of Days',
                        value: '60',
                        originalValue: '60',
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'SELF' },
                    { si: 500000, revisedSI: 500000, relationship: 'SELF' },
                ],
            },
            {
                ruleIndex: 1,
                fields: [
                    {
                        key: 'LIM_POSTHOSP_NODAYS',
                        label: 'No. of Days',
                        value: '60',
                        originalValue: '60',
                    },
                    {
                        key: 'LIM_POSTHOSP_FLATAMT',
                        label: 'Flat Amount',
                        value: 4000,
                        originalValue: 4000,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'SPOUSE' },
                    { si: 500000, revisedSI: 500000, relationship: 'SPOUSE' },
                    { si: 200000, revisedSI: 200000, relationship: 'CHILD' },
                    { si: 500000, revisedSI: 500000, relationship: 'CHILD' },
                    { si: 200000, revisedSI: 100000, relationship: 'PARENT' },
                    { si: 500000, revisedSI: 250000, relationship: 'PARENT' },
                ],
            },
        ],
    },
    {
        coverCode: 'MATEXP',
        coverLabel: 'Maternity Expenses',
        limitType: ['FLATAMT'],
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_MATEXP_FLATAMT_NORMAL_METRO',
                        label: 'Normal / Metro',
                        value: 45000,
                        originalValue: 45000,
                    },
                    {
                        key: 'LIM_MATEXP_FLATAMT_NORMAL_NONMETRO',
                        label: 'Normal / Non-Metro',
                        value: 45000,
                        originalValue: 45000,
                    },
                    {
                        key: 'LIM_MATEXP_FLATAMT_CSEC_METRO',
                        label: 'C-Sec / Metro',
                        value: 60000,
                        originalValue: 60000,
                    },
                    {
                        key: 'LIM_MATEXP_FLATAMT_CSEC_NONMETRO',
                        label: 'C-Sec / Non-Metro',
                        value: 60000,
                        originalValue: 60000,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'ALL' },
                ],
            },
            {
                ruleIndex: 1,
                fields: [
                    {
                        key: 'LIM_MATEXP_FLATAMT_NORMAL_METRO',
                        label: 'Normal / Metro',
                        value: 55000,
                        originalValue: 55000,
                    },
                    {
                        key: 'LIM_MATEXP_FLATAMT_NORMAL_NONMETRO',
                        label: 'Normal / Non-Metro',
                        value: 55000,
                        originalValue: 55000,
                    },
                    {
                        key: 'LIM_MATEXP_FLATAMT_CSEC_METRO',
                        label: 'C-Sec / Metro',
                        value: 70000,
                        originalValue: 70000,
                    },
                    {
                        key: 'LIM_MATEXP_FLATAMT_CSEC_NONMETRO',
                        label: 'C-Sec / Non-Metro',
                        value: 70000,
                        originalValue: 70000,
                    },
                ],
                applicability: [
                    { si: 500000, revisedSI: 500000, relationship: 'ALL' },
                ],
            },
        ],
    },
    {
        coverCode: 'OPD',
        coverLabel: 'Out Patient Department',
        limitType: ['FLATAMT'],
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_OPD_FLATAMT',
                        label: 'Flat Amount',
                        value: 5000,
                        originalValue: 5000,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'ALL' },
                ],
            },
            {
                ruleIndex: 1,
                fields: [
                    {
                        key: 'LIM_OPD_FLATAMT',
                        label: 'Flat Amount',
                        value: 10000,
                        originalValue: 10000,
                    },
                ],
                applicability: [
                    { si: 500000, revisedSI: 500000, relationship: 'ALL' },
                ],
            },
        ],
    },
    {
        coverCode: 'AMBULANCE',
        coverLabel: 'Ambulance Cover',
        limitType: ['PCTOFSI'],
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_AMBULANCE_PCTOFSI',
                        label: '% of SI',
                        value: 0.02,
                        originalValue: 0.02,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 200000, relationship: 'ALL' },
                ],
            },
            {
                ruleIndex: 1,
                fields: [
                    {
                        key: 'LIM_AMBULANCE_PCTOFSI',
                        label: '% of SI',
                        value: 0.05,
                        originalValue: 0.05,
                    },
                ],
                applicability: [
                    { si: 500000, revisedSI: 500000, relationship: 'ALL' },
                ],
            },
        ],
    },
    {
        coverCode: 'SUBFLOATER',
        coverLabel: 'Sub-Floater',
        limitType: ['PCTOFSI'],
        rules: [
            {
                ruleIndex: 0,
                fields: [
                    {
                        key: 'LIM_SUBFLOATER_PCTOFSI',
                        label: '% of SI',
                        value: 0.5,
                        originalValue: 0.5,
                    },
                ],
                applicability: [
                    { si: 200000, revisedSI: 100000, relationship: 'PARENT' },
                    { si: 500000, revisedSI: 250000, relationship: 'PARENT' },
                ],
            },
        ],
    },
]

// =============================================================================
// Public API — get demo UW data
// =============================================================================

export const getUWDemoQuoteData = (): IUWQuoteData => ({
    quotationId: 'Q000000007694',
    quotationGroupId: 'QG000000001339',
    proposerName: 'John Doe',
    contactPersonName: 'John Doe',
    proposerEmail: 'test@example.com',
    proposerContact: '+919123456780',
    status: 'UW-PENDING',
    effectiveDate: '2026-02-12',
    policyStartDate: '2026-01-31',
    policyEndDate: '2024-12-31',
    totalLives: 530,
    noEmployees: 120,
    noSpouse: 112,
    noChildren: 98,
    noParents: 200,
    productId: 35002,
    lob: 'GHI',
    sublob: 'GMC',
    calcMethod: 'PORTFOLIO',
    basisOfRating: 'SIAGEBAND_PERLIFE',
    siType: 'INFF',
    fundingType: 'NONCONTRIB',
    planType: 'BASE',
    businessType: 'NEWBUSINESS',
    industryType: 'ASSOCN',
    industryCategory: 'CAUTION',
    location: 'MUMB',
    renewalCount: 15,
    familyDefinition: 'EMPSPCHLDPARORPARLAW',
    avgSI: 335283.02,
    prSI: [200000, 500000],
    inputData: {},
    outputData: OUTPUT_PR,
    demography: DEMOGRAPHY,
    coverageFlags: COVERAGE_FLAGS,
})

export const getUWDemoLoadings = (): IUWLoadingItem[] => {
    const pr = OUTPUT_PR
    const items: Omit<IUWLoadingItem, 'rateRefKey' | 'premiumRefKey'>[] = [
        // Risk Loadings
        {
            keyword: 'PED',
            label: 'Pre-Existing Disease',
            category: 'risk',
            originalRate: getScalar(pr, 'PED_RATE'),
            modifiedRate: getScalar(pr, 'PED_RATE'),
            rateKey: 'PED_RATE',
            premiumKeyword: 'PED_PREM',
            originalPremium: getScalar(pr, 'PED_PREM'),
            modifiedPremium: getScalar(pr, 'PED_PREM'),
            isEditable: true,
        },
        {
            keyword: 'INDUSTRYTYPE',
            label: 'Industry Type',
            category: 'risk',
            originalRate: getScalar(pr, 'INDUSTRYTYPE_RATE'),
            modifiedRate: getScalar(pr, 'INDUSTRYTYPE_RATE'),
            rateKey: 'INDUSTRYTYPE_RATE',
            premiumKeyword: 'INDUSTRYTYPE_PREM',
            originalPremium: getScalar(pr, 'INDUSTRYTYPE_PREM'),
            modifiedPremium: getScalar(pr, 'INDUSTRYTYPE_PREM'),
            isEditable: true,
        },
        {
            keyword: 'LOCATION',
            label: 'Location',
            category: 'risk',
            originalRate: getScalar(pr, 'LOCATION_RATE'),
            modifiedRate: getScalar(pr, 'LOCATION_RATE'),
            rateKey: 'LOCATION_RATE',
            premiumKeyword: 'LOCATION_PREM',
            originalPremium: getScalar(pr, 'LOCATION_PREM'),
            modifiedPremium: getScalar(pr, 'LOCATION_PREM'),
            isEditable: true,
        },
        {
            keyword: 'GROUPSIZE',
            label: 'Group Size',
            category: 'risk',
            originalRate: 0,
            modifiedRate: 0,
            rateKey: '',
            premiumKeyword: 'GROUPSIZE_PREM',
            originalPremium: getScalar(pr, 'GROUPSIZE_PREM'),
            modifiedPremium: getScalar(pr, 'GROUPSIZE_PREM'),
            isEditable: false,
        },
        {
            keyword: 'RISK_RATIONALIZATION',
            label: 'Risk Rationalization',
            category: 'risk',
            originalRate: getScalar(pr, 'RISK_RATIONALIZATION_RATE'),
            modifiedRate: getScalar(pr, 'RISK_RATIONALIZATION_RATE'),
            rateKey: 'RISK_RATIONALIZATION_RATE',
            premiumKeyword: 'RISK_RATIONALIZATION_PREM',
            originalPremium: getScalar(pr, 'RISK_RATIONALIZATION_PREM'),
            modifiedPremium: getScalar(pr, 'RISK_RATIONALIZATION_PREM'),
            isEditable: true,
        },
        {
            keyword: 'FLOATER',
            label: 'Floater Discount',
            category: 'risk',
            originalRate: getScalar(pr, 'FLOATER_RATE'),
            modifiedRate: getScalar(pr, 'FLOATER_RATE'),
            rateKey: 'FLOATER_RATE',
            premiumKeyword: '',
            originalPremium: 0,
            modifiedPremium: 0,
            isEditable: true,
        },

        // Adjustments
        {
            keyword: 'DOMICILIARY',
            label: 'Domiciliary',
            category: 'adjustment',
            originalRate: getScalar(pr, 'DOMICILIARY_RATE'),
            modifiedRate: getScalar(pr, 'DOMICILIARY_RATE'),
            rateKey: 'DOMICILIARY_RATE',
            premiumKeyword: 'DOMICILIARY_PREM',
            originalPremium: getScalar(pr, 'DOMICILIARY_PREM'),
            modifiedPremium: getScalar(pr, 'DOMICILIARY_PREM'),
            isEditable: true,
        },
        {
            keyword: 'NETWORK_TYPE',
            label: 'Network (PPO)',
            category: 'adjustment',
            originalRate: getScalar(pr, 'NETWORK_TYPE_RATE'),
            modifiedRate: getScalar(pr, 'NETWORK_TYPE_RATE'),
            rateKey: 'NETWORK_TYPE_RATE',
            premiumKeyword: 'NETWORK_TYPE_PREM',
            originalPremium: getScalar(pr, 'NETWORK_TYPE_PREM'),
            modifiedPremium: getScalar(pr, 'NETWORK_TYPE_PREM'),
            isEditable: true,
        },
        {
            keyword: 'NON_PAYABLE_EXPENSE',
            label: 'Non-Payable Expense',
            category: 'adjustment',
            originalRate: getScalar(pr, 'NON_PAYABLE_EXPENSE_RATE'),
            modifiedRate: getScalar(pr, 'NON_PAYABLE_EXPENSE_RATE'),
            rateKey: 'NON_PAYABLE_EXPENSE_RATE',
            premiumKeyword: 'NON_PAYABLE_EXPENSE_PREM',
            originalPremium: getScalar(pr, 'NON_PAYABLE_EXPENSE_PREM'),
            modifiedPremium: getScalar(pr, 'NON_PAYABLE_EXPENSE_PREM'),
            isEditable: true,
        },
        {
            keyword: 'INITIAL_WAIT_PRD_APPL',
            label: 'Initial Wait Period',
            category: 'adjustment',
            originalRate: getScalar(pr, 'INITIAL_WAIT_PRD_APPL_RATE'),
            modifiedRate: getScalar(pr, 'INITIAL_WAIT_PRD_APPL_RATE'),
            rateKey: 'INITIAL_WAIT_PRD_APPL_RATE',
            premiumKeyword: 'INITIAL_WAIT_PRD_APPL_PREM',
            originalPremium: getScalar(pr, 'INITIAL_WAIT_PRD_APPL_PREM'),
            modifiedPremium: getScalar(pr, 'INITIAL_WAIT_PRD_APPL_PREM'),
            isEditable: true,
        },
        {
            keyword: 'SPECIFIC_DISEASE_WAIT_PRD',
            label: 'Specific Disease Wait',
            category: 'adjustment',
            originalRate: getScalar(pr, 'SPECIFIC_DISEASE_WAIT_PRD_RATE'),
            modifiedRate: getScalar(pr, 'SPECIFIC_DISEASE_WAIT_PRD_RATE'),
            rateKey: 'SPECIFIC_DISEASE_WAIT_PRD_RATE',
            premiumKeyword: 'SPECIFIC_DISEASE_WAIT_PRD_PREM',
            originalPremium: getScalar(pr, 'SPECIFIC_DISEASE_WAIT_PRD_PREM'),
            modifiedPremium: getScalar(pr, 'SPECIFIC_DISEASE_WAIT_PRD_PREM'),
            isEditable: true,
        },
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
            keyword: 'TPA',
            label: 'TPA Fee',
            category: 'commercial',
            originalRate: getScalar(pr, 'TPA_RATE'),
            modifiedRate: getScalar(pr, 'TPA_RATE'),
            rateKey: 'TPA_RATE',
            premiumKeyword: 'TPA_PREM',
            originalPremium: getScalar(pr, 'TPA_PREM'),
            modifiedPremium: getScalar(pr, 'TPA_PREM'),
            isEditable: true,
        },
        {
            keyword: 'OPEN_PROFIT_MARGIN',
            label: 'Profit Margin',
            category: 'commercial',
            originalRate: getScalar(pr, 'OPEN_PROFIT_MARGIN_RATE'),
            modifiedRate: getScalar(pr, 'OPEN_PROFIT_MARGIN_RATE'),
            rateKey: 'OPEN_PROFIT_MARGIN_RATE',
            premiumKeyword: 'OPEN_PROFIT_MARGIN_PREM',
            originalPremium: getScalar(pr, 'OPEN_PROFIT_MARGIN_PREM'),
            modifiedPremium: getScalar(pr, 'OPEN_PROFIT_MARGIN_PREM'),
            isEditable: true,
        },
    ]
    return items.map((item) => ({
        ...item,
        rateRefKey: '0',
        premiumRefKey: '0',
    }))
}

export const getUWDemoCoverPremiums = (): IUWCoverPremiumItem[] => {
    const pr = OUTPUT_PR
    const items: Omit<IUWCoverPremiumItem, 'premiumRefKey'>[] = [
        {
            coverCode: 'BASIC',
            label: 'Base Premium',
            originalPremium: getScalar(pr, 'BASIC_PREM'),
            modifiedPremium: getScalar(pr, 'BASIC_PREM'),
            premiumKey: 'BASIC_PREM',
            isEnabled: true,
            isEditable: false,
        },
        {
            coverCode: 'COPAY',
            label: 'Copay Adjustment',
            originalPremium: getScalar(pr, 'COPAY_PREM'),
            modifiedPremium: getScalar(pr, 'COPAY_PREM'),
            premiumKey: 'COPAY_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'ROOMRENT',
            label: 'Room Rent',
            originalPremium: getScalar(pr, 'ROOMRENT_PREM'),
            modifiedPremium: getScalar(pr, 'ROOMRENT_PREM'),
            premiumKey: 'ROOMRENT_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'PREHOSP',
            label: 'Pre-Hospitalization',
            originalPremium: getScalar(pr, 'PREHOSP_PREM'),
            modifiedPremium: getScalar(pr, 'PREHOSP_PREM'),
            premiumKey: 'PREHOSP_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'POSTHOSP',
            label: 'Post-Hospitalization',
            originalPremium: getScalar(pr, 'POSTHOSP_PREM'),
            modifiedPremium: getScalar(pr, 'POSTHOSP_PREM'),
            premiumKey: 'POSTHOSP_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'MATEXP',
            label: 'Maternity',
            originalPremium: getScalar(pr, 'MATEXP_PREM'),
            modifiedPremium: getScalar(pr, 'MATEXP_PREM'),
            premiumKey: 'MATEXP_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'OPD',
            label: 'OPD',
            originalPremium: getScalar(pr, 'OPD_PREM'),
            modifiedPremium: getScalar(pr, 'OPD_PREM'),
            premiumKey: 'OPD_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'AMBULANCE',
            label: 'Ambulance',
            originalPremium: getScalar(pr, 'AMBULANCE_PREM'),
            modifiedPremium: getScalar(pr, 'AMBULANCE_PREM'),
            premiumKey: 'AMBULANCE_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'AYUSH',
            label: 'Ayush',
            originalPremium: getScalar(pr, 'AYUSH_PREM'),
            modifiedPremium: getScalar(pr, 'AYUSH_PREM'),
            premiumKey: 'AYUSH_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'ANIMALBITE',
            label: 'Animal Bite',
            originalPremium: getScalar(pr, 'ANIMALBITE_PREM'),
            modifiedPremium: getScalar(pr, 'ANIMALBITE_PREM'),
            premiumKey: 'ANIMALBITE_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'NEWBORNCVR',
            label: 'Newborn Cover',
            originalPremium: getScalar(pr, 'NEWBORNCVR_PREM'),
            modifiedPremium: getScalar(pr, 'NEWBORNCVR_PREM'),
            premiumKey: 'NEWBORNCVR_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'ORGANDONOR',
            label: 'Organ Donor',
            originalPremium: getScalar(pr, 'ORGANDONOR_PREM'),
            modifiedPremium: getScalar(pr, 'ORGANDONOR_PREM'),
            premiumKey: 'ORGANDONOR_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'SIREFILL',
            label: 'SI Refill',
            originalPremium: getScalar(pr, 'SIREFILL_PREM'),
            modifiedPremium: getScalar(pr, 'SIREFILL_PREM'),
            premiumKey: 'SIREFILL_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'SUBFLOATER',
            label: 'Sub-Floater',
            originalPremium: getScalar(pr, 'SUBFLOATER_PREM'),
            modifiedPremium: getScalar(pr, 'SUBFLOATER_PREM'),
            premiumKey: 'SUBFLOATER_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'WELLNESS',
            label: 'Wellness',
            originalPremium: getScalar(pr, 'WELLNESS_PREM'),
            modifiedPremium: getScalar(pr, 'WELLNESS_PREM'),
            premiumKey: 'WELLNESS_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'ADDLACCSI',
            label: 'Additional Accident',
            originalPremium: getScalar(pr, 'ADDLACCSI_PREM'),
            modifiedPremium: getScalar(pr, 'ADDLACCSI_PREM'),
            premiumKey: 'ADDLACCSI_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'ADDLCISI',
            label: 'Additional CI',
            originalPremium: getScalar(pr, 'ADDLCISI_PREM'),
            modifiedPremium: getScalar(pr, 'ADDLCISI_PREM'),
            premiumKey: 'ADDLCISI_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'HORMONREPLACEMENT',
            label: 'Hormone Replacement',
            originalPremium: getScalar(pr, 'HORMONREPLACEMENT_PREM'),
            modifiedPremium: getScalar(pr, 'HORMONREPLACEMENT_PREM'),
            premiumKey: 'HORMONREPLACEMENT_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'REPRODTREAT',
            label: 'Reproductive Treatment',
            originalPremium: getScalar(pr, 'ASSISTIVE_REPRODTREAT_PREM'),
            modifiedPremium: getScalar(pr, 'ASSISTIVE_REPRODTREAT_PREM'),
            premiumKey: 'ASSISTIVE_REPRODTREAT_PREM',
            isEnabled: true,
            isEditable: true,
        },
        {
            coverCode: 'NONPAYEXP',
            label: 'Non-Payable Expense',
            originalPremium: getScalar(pr, 'NON_PAYABLE_EXPENSE_PREM'),
            modifiedPremium: getScalar(pr, 'NON_PAYABLE_EXPENSE_PREM'),
            premiumKey: 'NON_PAYABLE_EXPENSE_PREM',
            isEnabled: true,
            isEditable: true,
        },
    ]
    return items.map((item) => ({ ...item, premiumRefKey: '0' }))
}

export const getUWDemoMethodPremiums = (): IUWMethodPremium[] => {
    const totalLives = 530

    const portfolioPrem = getScalar(OUTPUT_PR, 'PORTFOLIO_PREM_EXCL_GST')
    const burnPrem = getScalar(OUTPUT_PR, 'BURN_PREM_EXCL_GST')
    const perlifePrem = getScalar(OUTPUT_PR, 'PERLIFE_PREM_EXCL_GST')

    return [
        {
            method: 'PORTFOLIOMETHOD',
            label: 'Portfolio',
            premiumExclGST: portfolioPrem,
            originalPremiumExclGST: portfolioPrem,
            premiumKeyword: 'GROSS_PREM',
            perLifeCost: totalLives > 0 ? portfolioPrem / totalLives : 0,
            isAvailable: portfolioPrem > 0,
            riskBase: 0,
            originalRiskBase: 0,
            riskBaseKeyword: 'RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
        {
            method: 'BURN',
            label: 'Burn Method',
            premiumExclGST: burnPrem,
            originalPremiumExclGST: burnPrem,
            premiumKeyword: 'BURN_PREM_EXCL_GST',
            perLifeCost: totalLives > 0 ? burnPrem / totalLives : 0,
            isAvailable: burnPrem > 0,
            riskBase: 0,
            originalRiskBase: 0,
            riskBaseKeyword: 'BURN_RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
        {
            method: 'FREQUENCY',
            label: 'Frequency & Severity',
            premiumExclGST: 0,
            originalPremiumExclGST: 0,
            premiumKeyword: 'FREQUENCY_PREM_EXCL_GST',
            perLifeCost: 0,
            isAvailable: false,
            riskBase: 0,
            originalRiskBase: 0,
            riskBaseKeyword: 'FREQUENCY_RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
        {
            method: 'PERLIFECOST',
            label: 'Per Life Cost',
            premiumExclGST: perlifePrem,
            originalPremiumExclGST: perlifePrem,
            premiumKeyword: 'PERLIFE_PREM_EXCL_GST',
            perLifeCost: totalLives > 0 ? perlifePrem / totalLives : 0,
            isAvailable: perlifePrem > 0,
            riskBase: 0,
            originalRiskBase: 0,
            riskBaseKeyword: 'TOTAL_PERLIFE_RISK_PREM',
            isEditable: false,
            isRiskEditable: false,
        },
    ]
}

export const getUWDemoBlending = (): IUWBlendingConfig => ({
    isBlendingEnabled: false,
    weights: {
        PORTFOLIOMETHOD: 100,
        BURN: 0,
        FREQUENCY: 0,
        PERLIFECOST: 0,
    },
    blendedPremiumExclGST: getScalar(OUTPUT_PR, 'PORTFOLIO_PREM_EXCL_GST'),
})

export const getUWDemoLimits = (): IUWLimitItem[] => LIMITS

export const getUWDemoGSTRate = (): number =>
    getScalar(OUTPUT_PR, 'GST_RATE', 0.18)
