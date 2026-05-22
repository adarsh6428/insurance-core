/**
 * GTL Quotation Demo Data
 * Builds API-response-shaped mock data from uwDemoData company profiles.
 * Used by service files when getGTLDemoMode() is true.
 *
 * Key changes vs. original:
 * - 3 plan variants per company (Standard, Enhanced, Economy) for comparison
 * - Rich inputdata with DEMOGRAPHYDETAILS, _FLAG keys, rates, dates
 * - Flat PR output (keyed by '0') for UW state + nested rider PR for premium parser
 * - FORMULA.FORMULADETAIL embedded in outputdata for pricing/loadings/methods
 * - stpdetail array in IStpEvaluationResponse format
 * - workflowinfo array for timeline
 * - CLIENTDETAIL / RMDETAIL / IMDDETAIL attributes for Group Info tab
 */
import type { IGTLPlanRateTableEntry } from '../../types/gtl.types'

import { buildDemoMemberData } from './memberDemoData'
import {
    GTL_DEMO_COMPANIES,
    getCompanyProfiles,
    getGTLDemoSTPRules,
    COMPANY_OUTPUTS,
    COMPANY_DEMOGRAPHY,
    COMPANY_FLAGS,
    buildOutputPR,
    type GTLDemoCompanyKey,
} from './uwDemoData'

// =============================================================================
// Constants
// =============================================================================

const COMPANY_KEYS: GTLDemoCompanyKey[] = [
    'nexusTech',
    'bharatHeavy',
    'samridhiFinancial',
    'pinnacleInfra',
]

/** Stable demo timestamp */
const DEMO_TS = '2026-02-20T10:30:00.000Z'

type PlanVariant = 'standard' | 'enhanced' | 'economy'

/** Rider premium ratios relative to base premium (for Enhanced variant filling) */
const RIDER_RATIOS: Record<string, number> = {
    ADB_PREM: 0.2,
    ATPD_PREM: 0.1,
    CI_PREM: 0.15,
    TI_PREM: 0.05,
    WOP_PREM: 0.025,
    SPOUSECOVER_PREM: 0.07,
    CHILDEDU_PREM: 0.04,
}

const ALL_COVER_CODES = [
    'BASEGTL',
    'ADB',
    'ATPD',
    'CI',
    'TI',
    'WOP',
    'SPOUSECOVER',
    'CHILDEDU',
]
const ECONOMY_COVERS = new Set(['BASEGTL', 'ADB', 'ATPD'])

// Rider premium data per company (mirrors uwDemoData — used by buildDemoCalcResponse)
const RIDER_PREMIUMS: Record<GTLDemoCompanyKey, Record<string, number>> = {
    nexusTech: {
        BASEGTL_PREMIUM: 1944000,
        ADB_PREMIUM: 388800,
        ATPD_PREMIUM: 194400,
        CI_PREMIUM: 291600,
        TI_PREMIUM: 97200,
        WOP_PREMIUM: 48600,
        SPOUSECOVER_PREMIUM: 136080,
        CHILDEDU_PREMIUM: 77760,
        TAX_AMOUNT: 648432,
        TOTAL_SA: 10800000000,
        TOTAL_LIVES: 2500,
        BASEGTL_RATEPERMILLE: 1.8,
    },
    bharatHeavy: {
        BASEGTL_PREMIUM: 7200000,
        ADB_PREMIUM: 1440000,
        ATPD_PREMIUM: 720000,
        CI_PREMIUM: 0,
        TI_PREMIUM: 360000,
        WOP_PREMIUM: 0,
        SPOUSECOVER_PREMIUM: 0,
        CHILDEDU_PREMIUM: 0,
        TAX_AMOUNT: 1837296,
        TOTAL_SA: 4000000000,
        TOTAL_LIVES: 8000,
        BASEGTL_RATEPERMILLE: 3.6,
    },
    samridhiFinancial: {
        BASEGTL_PREMIUM: 1260000,
        ADB_PREMIUM: 252000,
        ATPD_PREMIUM: 126000,
        CI_PREMIUM: 378000,
        TI_PREMIUM: 63000,
        WOP_PREMIUM: 31500,
        SPOUSECOVER_PREMIUM: 176400,
        CHILDEDU_PREMIUM: 100800,
        TAX_AMOUNT: 453600,
        TOTAL_SA: 6000000000,
        TOTAL_LIVES: 1200,
        BASEGTL_RATEPERMILLE: 2.1,
    },
    pinnacleInfra: {
        BASEGTL_PREMIUM: 4500000,
        ADB_PREMIUM: 900000,
        ATPD_PREMIUM: 450000,
        CI_PREMIUM: 0,
        TI_PREMIUM: 225000,
        WOP_PREMIUM: 0,
        SPOUSECOVER_PREMIUM: 315000,
        CHILDEDU_PREMIUM: 0,
        TAX_AMOUNT: 1312200,
        TOTAL_SA: 2250000000,
        TOTAL_LIVES: 4500,
        BASEGTL_RATEPERMILLE: 4.0,
    },
}

// =============================================================================
// Plan Variants (3 plans per company for comparison)
// =============================================================================

const PLAN_VARIANTS: Record<
    GTLDemoCompanyKey,
    Array<{
        quotationid: string
        planname: string
        variant: PlanVariant
        refno: string
    }>
> = {
    nexusTech: [
        {
            quotationid: 'Q_DEMO_9001A',
            planname: 'Plan A - Standard',
            variant: 'standard',
            refno: 'GTL-DEMO-NT-001A',
        },
        {
            quotationid: 'Q_DEMO_9001B',
            planname: 'Plan B - Enhanced',
            variant: 'enhanced',
            refno: 'GTL-DEMO-NT-001B',
        },
        {
            quotationid: 'Q_DEMO_9001C',
            planname: 'Plan C - Economy',
            variant: 'economy',
            refno: 'GTL-DEMO-NT-001C',
        },
    ],
    bharatHeavy: [
        {
            quotationid: 'Q_DEMO_9002A',
            planname: 'Plan A - Standard',
            variant: 'standard',
            refno: 'GTL-DEMO-BH-002A',
        },
        {
            quotationid: 'Q_DEMO_9002B',
            planname: 'Plan B - Enhanced',
            variant: 'enhanced',
            refno: 'GTL-DEMO-BH-002B',
        },
        {
            quotationid: 'Q_DEMO_9002C',
            planname: 'Plan C - Economy',
            variant: 'economy',
            refno: 'GTL-DEMO-BH-002C',
        },
    ],
    samridhiFinancial: [
        {
            quotationid: 'Q_DEMO_9003A',
            planname: 'Plan A - Standard',
            variant: 'standard',
            refno: 'GTL-DEMO-SF-003A',
        },
        {
            quotationid: 'Q_DEMO_9003B',
            planname: 'Plan B - Enhanced',
            variant: 'enhanced',
            refno: 'GTL-DEMO-SF-003B',
        },
        {
            quotationid: 'Q_DEMO_9003C',
            planname: 'Plan C - Economy',
            variant: 'economy',
            refno: 'GTL-DEMO-SF-003C',
        },
    ],
    pinnacleInfra: [
        {
            quotationid: 'Q_DEMO_9004A',
            planname: 'Plan A - Standard',
            variant: 'standard',
            refno: 'GTL-DEMO-PI-004A',
        },
        {
            quotationid: 'Q_DEMO_9004B',
            planname: 'Plan B - Enhanced',
            variant: 'enhanced',
            refno: 'GTL-DEMO-PI-004B',
        },
        {
            quotationid: 'Q_DEMO_9004C',
            planname: 'Plan C - Economy',
            variant: 'economy',
            refno: 'GTL-DEMO-PI-004C',
        },
    ],
}

// =============================================================================
// Quotation Group IDs (stable for demo)
// =============================================================================

const DEMO_GROUPS: Record<GTLDemoCompanyKey, { quotationgroupid: string }> = {
    nexusTech: { quotationgroupid: 'QG_DEMO_9001' },
    bharatHeavy: { quotationgroupid: 'QG_DEMO_9002' },
    samridhiFinancial: { quotationgroupid: 'QG_DEMO_9003' },
    pinnacleInfra: { quotationgroupid: 'QG_DEMO_9004' },
}

// =============================================================================
// Resolve Quotation ID → Company + Variant
// =============================================================================

function resolveQuotationId(quotationId: string): {
    companyKey: GTLDemoCompanyKey
    variant: PlanVariant
    planIndex: number
    quotationid: string
    quotationrefno: string
    planname: string
} | null {
    // Check plan variant IDs (Q_DEMO_9001A, Q_DEMO_9002B, etc.)
    for (const companyKey of COMPANY_KEYS) {
        const variants = PLAN_VARIANTS[companyKey]
        const idx = variants.findIndex((v) => v.quotationid === quotationId)
        if (idx >= 0) {
            const plan = variants[idx]
            return {
                companyKey,
                variant: plan.variant,
                planIndex: idx,
                quotationid: plan.quotationid,
                quotationrefno: plan.refno,
                planname: plan.planname,
            }
        }
    }

    // Legacy single-plan IDs: Q_DEMO_9001 → Q_DEMO_9001A (standard)
    const legacyMatch = quotationId.match(/^Q_DEMO_(900[1-4])$/)
    if (legacyMatch) {
        const num = parseInt(legacyMatch[1], 10)
        const companyKey = COMPANY_KEYS[num - 9001]
        if (companyKey) {
            const plan = PLAN_VARIANTS[companyKey][0]
            return {
                companyKey,
                variant: 'standard',
                planIndex: 0,
                quotationid: plan.quotationid,
                quotationrefno: plan.refno,
                planname: plan.planname,
            }
        }
    }

    return null
}

// =============================================================================
// Variant Output Builder
// =============================================================================

function buildVariantOutput(
    companyKey: GTLDemoCompanyKey,
    variant: PlanVariant
): Record<string, number> {
    const base = COMPANY_OUTPUTS[companyKey]
    const result: Record<string, number> = {}

    if (variant === 'standard') {
        Object.assign(result, base)
    } else {
        const scale = variant === 'enhanced' ? 1.18 : 0.82

        for (const [key, value] of Object.entries(base)) {
            const isPremium =
                key.endsWith('_PREM') ||
                key.endsWith('_PREM_EXCL_GST') ||
                key === 'GST' ||
                key === 'TAX_AMOUNT' ||
                key === 'PREMIUM_WITH_TAX' ||
                key === 'GROSS_PREM' ||
                key === 'TOTAL_PREM_BEFORE_TAX' ||
                key === 'BASIC_PREM' ||
                key === 'PREM_CALC' ||
                key === 'RISK_PREM'
            result[key] = isPremium ? Math.round(value * scale) : value
        }

        if (variant === 'enhanced') {
            // Fill in any disabled rider premiums using ratio of base premium
            for (const [riderKey, ratio] of Object.entries(RIDER_RATIOS)) {
                if (result[riderKey] === 0) {
                    result[riderKey] = Math.round(result.BASEGTL_PREM * ratio)
                }
            }
        }

        if (variant === 'economy') {
            // Zero out disabled rider premiums
            for (const rider of [
                'CI',
                'TI',
                'WOP',
                'SPOUSECOVER',
                'CHILDEDU',
            ]) {
                result[`${rider}_PREM`] = 0
            }
        }

        // Recalculate addon total
        const addonKeys = [
            'ADB_PREM',
            'ATPD_PREM',
            'CI_PREM',
            'TI_PREM',
            'WOP_PREM',
            'SPOUSECOVER_PREM',
            'CHILDEDU_PREM',
        ]
        result.ADDON_TOTAL_PREM = addonKeys.reduce(
            (s, k) => s + (result[k] || 0),
            0
        )

        // Recalculate GST and totals
        result.TOTAL_PREM_BEFORE_TAX = result.GROSS_PREM
        result.GST = Math.round(result.GROSS_PREM * 0.18)
        result.TAX_AMOUNT = result.GST
        result.PREMIUM_WITH_TAX = result.GROSS_PREM + result.GST
    }

    // Add rider rate keywords (needed by cover rate groups in UW state)
    const baseRate = result.BASE_RATE_PER_MILLE
    result.ADB_RATE = +(baseRate * 0.2).toFixed(4)
    result.ATPD_RATE = +(baseRate * 0.1).toFixed(4)
    result.CI_RATE = +(baseRate * 0.15).toFixed(4)
    result.TI_RATE = +(baseRate * 0.05).toFixed(4)
    result.WOP_RATE = +(baseRate * 0.025).toFixed(4)
    result.SPOUSECOVER_RATE = +(baseRate * 0.07).toFixed(4)
    result.CHILDEDU_RATE = +(baseRate * 0.04).toFixed(4)

    return result
}

// =============================================================================
// Nested Rider PR (for parseGTLPremiumFromOutput)
// =============================================================================

function buildNestedRiderPR(
    output: Record<string, number>
): Record<string, Record<string, unknown>> {
    return {
        BASEGTL: {
            BASEGTL_PREMIUM: output.BASEGTL_PREM,
            BASEGTL_RATEPERMILLE: output.BASE_RATE_PER_MILLE,
        },
        ADB: { ADB_PREMIUM: output.ADB_PREM },
        ATPD: { ATPD_PREMIUM: output.ATPD_PREM },
        CI: { CI_PREMIUM: output.CI_PREM },
        TI: { TI_PREMIUM: output.TI_PREM },
        WOP: { WOP_PREMIUM: output.WOP_PREM },
        SPOUSECOVER: { SPOUSECOVER_PREMIUM: output.SPOUSECOVER_PREM },
        CHILDEDU: { CHILDEDU_PREMIUM: output.CHILDEDU_PREM },
        TAX: { TAX_AMOUNT: output.TAX_AMOUNT },
        SUMMARY: { TOTAL_SA: output.TOTAL_SA, TOTAL_LIVES: output.TOTAL_LIVES },
    }
}

// =============================================================================
// Variant Flag Helpers
// =============================================================================

function getVariantEnabledCovers(
    companyKey: GTLDemoCompanyKey,
    variant: PlanVariant
): Set<string> {
    if (variant === 'enhanced') return new Set(ALL_COVER_CODES)
    if (variant === 'economy') return new Set(ECONOMY_COVERS)
    // Standard: use company base flags
    return new Set(
        COMPANY_FLAGS[companyKey]
            .filter((f) => f.isEnabled)
            .map((f) => f.code.replace('_FLAG', ''))
    )
}

// =============================================================================
// Input Data Builder
// =============================================================================

function buildDemoInputData(
    companyKey: GTLDemoCompanyKey,
    variant: PlanVariant,
    variantOutput: Record<string, number>
): Record<string, unknown> {
    const profile = GTL_DEMO_COMPANIES[companyKey]
    const enabledCovers = getVariantEnabledCovers(companyKey, variant)
    const demography = COMPANY_DEMOGRAPHY[companyKey]

    // Build DEMOGRAPHYDETAILS array from demography rows
    const DEMOGRAPHYDETAILS = demography.map((row) => ({
        FROMAGEDEMOGRAPHY: row.fromAge,
        TOAGEDEMOGRAPHY: row.toAge,
        SADEMOGRAPHY: row.sumAssured,
        COUNTOFMEMBERS: row.count,
        OCCUPATIONCLASS: row.occupationClass,
    }))

    // Build flag keys
    const flags: Record<string, string> = {}
    for (const code of ALL_COVER_CODES) {
        flags[`${code}_FLAG`] = enabledCovers.has(code) ? 'Y' : 'N'
    }

    // All rate keywords from output
    const rateKeys: Record<string, number> = {}
    for (const [key, value] of Object.entries(variantOutput)) {
        if (key.endsWith('_RATE') || key.endsWith('_PER_MILLE')) {
            rateKeys[key] = value
        }
    }

    return {
        PROPOSERNAME: profile.name,
        CONTACTPERSONNAME: profile.contactPerson,
        PROPOSEREMAIL: profile.email,
        PROPOSERCONTACTNUM: profile.phone,

        EFFECTIVEDATE: '2026-04-01',
        POLICYSTARTDATE: '2026-04-01',
        POLICYENDDATE: '2027-03-31',

        TOTAL_LIVES: profile.lives,
        TOTAL_SA: profile.totalSA,
        AVG_SALARY: profile.avgSalary,

        SATYPE: profile.saType,
        SAMULTIPLIER: profile.saMultiplier,
        FUNDINGTYPE: profile.fundingType,
        BUSINESSTYPE: profile.businessType,
        TYPEOFBUSINESS: profile.businessType,
        INDUSTRYTYPE: profile.industry,
        INDUSTRYCATEGORY: profile.industryCategory,
        SCHEMETYPE: profile.schemeType,

        FREECOVERLIMIT: profile.freeCoverLimit,

        DEMOGRAPHYDETAILS,

        ...flags,
        ...rateKeys,

        BLENDING_ENABLED: 'N',
        BLEND_RATEPERMILLE_WT: 100,
        BLEND_AGEBAND_WT: 0,
        BLEND_EXPERIENCE_WT: 0,
        BLEND_OCCUPATION_WT: 0,
    }
}

// =============================================================================
// Formula Metadata Builder
// =============================================================================

function buildFormulaMetadata(
    companyKey: GTLDemoCompanyKey,
    variant: PlanVariant
): Array<{ formulakeyword: string; metadata: string }> {
    const enabledCovers = getVariantEnabledCovers(companyKey, variant)

    const entries: Array<{
        formulakeyword: string
        meta: Record<string, unknown>
    }> = []

    // Cover entries
    entries.push({
        formulakeyword: 'BASEGTL_PREM',
        meta: {
            uwCategory: 'cover',
            uwLabel: 'Base GTL Cover',
            uwRateKeywords: ['BASE_RATE_PER_MILLE'],
            coveragecode: 'BASEGTL',
            isoverwrite: 'UW',
        },
    })

    const riderEntries: Array<{
        code: string
        label: string
        rateKey: string
    }> = [
        { code: 'ADB', label: 'Accidental Death Benefit', rateKey: 'ADB_RATE' },
        {
            code: 'ATPD',
            label: 'Accidental Total & Permanent Disability',
            rateKey: 'ATPD_RATE',
        },
        { code: 'CI', label: 'Critical Illness', rateKey: 'CI_RATE' },
        { code: 'TI', label: 'Terminal Illness', rateKey: 'TI_RATE' },
        { code: 'WOP', label: 'Waiver of Premium', rateKey: 'WOP_RATE' },
        {
            code: 'SPOUSECOVER',
            label: 'Spouse Cover',
            rateKey: 'SPOUSECOVER_RATE',
        },
        {
            code: 'CHILDEDU',
            label: 'Children Education Benefit',
            rateKey: 'CHILDEDU_RATE',
        },
    ]

    for (const rider of riderEntries) {
        if (enabledCovers.has(rider.code)) {
            entries.push({
                formulakeyword: `${rider.code}_PREM`,
                meta: {
                    uwCategory: 'cover',
                    uwLabel: rider.label,
                    uwRateKeywords: [rider.rateKey],
                    coveragecode: rider.code,
                    isoverwrite: 'UW',
                },
            })
        }
    }

    // Risk loadings
    const riskEntries: Array<{
        keyword: string
        label: string
        rateKey: string
        editable: boolean
    }> = [
        {
            keyword: 'OCCUPATION_LOADING_PREM',
            label: 'Occupation Class Loading',
            rateKey: 'OCCUPATION_LOADING_RATE',
            editable: true,
        },
        {
            keyword: 'AGE_LOADING_PREM',
            label: 'Age Profile Loading',
            rateKey: 'AGE_LOADING_RATE',
            editable: true,
        },
        {
            keyword: 'GROUP_SIZE_PREM',
            label: 'Group Size Discount',
            rateKey: 'GROUP_SIZE_RATE',
            editable: false,
        },
        {
            keyword: 'INDUSTRY_PREM',
            label: 'Industry Type Loading',
            rateKey: 'INDUSTRY_RATE',
            editable: true,
        },
        {
            keyword: 'CLAIMS_EXPERIENCE_PREM',
            label: 'Claims Experience Loading',
            rateKey: 'CLAIMS_EXPERIENCE_RATE',
            editable: true,
        },
        {
            keyword: 'FCL_LOADING_PREM',
            label: 'Free Cover Limit Loading',
            rateKey: 'FCL_LOADING_RATE',
            editable: true,
        },
    ]

    for (const entry of riskEntries) {
        entries.push({
            formulakeyword: entry.keyword,
            meta: {
                uwCategory: 'risk',
                uwLabel: entry.label,
                uwRateKeywords: [entry.rateKey],
                ...(entry.editable ? { isoverwrite: 'UW' } : {}),
            },
        })
    }

    // Commercial entries
    const commercialEntries: Array<{
        keyword: string
        label: string
        rateKey: string
    }> = [
        {
            keyword: 'BROKERAGE_PREM',
            label: 'Brokerage',
            rateKey: 'BROKERAGE_RATE',
        },
        {
            keyword: 'REINSURANCE_PREM',
            label: 'Reinsurance Cost',
            rateKey: 'REINSURANCE_RATE',
        },
        {
            keyword: 'ADMIN_EXPENSE_PREM',
            label: 'Admin Expense',
            rateKey: 'ADMIN_EXPENSE_RATE',
        },
        {
            keyword: 'PROFIT_MARGIN_PREM',
            label: 'Profit Margin',
            rateKey: 'PROFIT_MARGIN_RATE',
        },
    ]

    for (const entry of commercialEntries) {
        entries.push({
            formulakeyword: entry.keyword,
            meta: {
                uwCategory: 'commercial',
                uwLabel: entry.label,
                uwRateKeywords: [entry.rateKey],
                isoverwrite: 'UW',
            },
        })
    }

    // Adjustment
    entries.push({
        formulakeyword: 'ADDLOADDISC_PREM',
        meta: {
            uwCategory: 'adjustment',
            uwLabel: 'Additional Load/Discount',
            uwRateKeywords: ['ADDLOADDISC_RATE'],
            isoverwrite: 'UW',
        },
    })

    // Method premiums
    const methodEntries: Array<{
        keyword: string
        label: string
        calcmethod: string
    }> = [
        {
            keyword: 'RATEPERMILLE_PREM_EXCL_GST',
            label: 'Rate per Mille',
            calcmethod: 'RATEPERMILLE',
        },
        {
            keyword: 'AGEBANDRATING_PREM_EXCL_GST',
            label: 'Age Band Rating',
            calcmethod: 'AGEBANDRATING',
        },
        {
            keyword: 'EXPERIENCERATING_PREM_EXCL_GST',
            label: 'Experience Rating',
            calcmethod: 'EXPERIENCERATING',
        },
        {
            keyword: 'OCCUPATIONRATING_PREM_EXCL_GST',
            label: 'Occupation Rating',
            calcmethod: 'OCCUPATIONRATING',
        },
    ]

    for (const entry of methodEntries) {
        entries.push({
            formulakeyword: entry.keyword,
            meta: {
                uwCategory: 'method',
                uwLabel: entry.label,
                calcmethod: entry.calcmethod,
            },
        })
    }

    // Final premium
    entries.push({
        formulakeyword: 'FINAL_PREM',
        meta: { uwIsFinalPremium: true, uwDiscountInput: 'ADDLOADDISC_RATE' },
    })

    return entries.map((e) => ({
        formulakeyword: e.formulakeyword,
        metadata: JSON.stringify(e.meta),
    }))
}

// =============================================================================
// STP Detail Builder (IStpEvaluationResponse format)
// =============================================================================

function buildDemoStpDetail(companyKey: GTLDemoCompanyKey) {
    const stpRules = getGTLDemoSTPRules(companyKey)

    const rulegroups = stpRules.map((rule) => {
        const passed = rule.status === 'PASS'
        return {
            rulegroup: rule.ruleCode,
            result: passed,
            metadata: passed
                ? undefined
                : {
                      severity: rule.status === 'FAIL' ? 'error' : 'warning',
                      onerror: rule.status === 'FAIL' ? 'stop' : 'continue',
                  },
            activestatus: true,
            validationrules: [
                {
                    validationcode: rule.ruleCode,
                    validationresult: passed,
                    ...(passed ? {} : { errormessage: rule.message }),
                },
            ],
        }
    })

    const allPassed = rulegroups.every((rg) => rg.result)

    return [
        {
            ruleset: 'GTL_STP_RULES',
            ruleresult: {
                result: allPassed,
                rulegroup: rulegroups,
            },
        },
    ]
}

// =============================================================================
// Workflow Info Builder (for timeline)
// =============================================================================

function buildDemoWorkflowInfo(planname: string, wfrequestid: number) {
    return [
        {
            wfrequestid,
            wfrequestmaster: {
                currentstatecode: 'NEEW',
                lastactioncategory: 'SUBMITTED',
                createdby: 'Agent Demo',
                createddate: '2026-02-18T14:30:00.000Z',
                activestatus: true,
            },
            allowedactions: [
                { actioncode: 'APPR', actionname: 'Approve', rolecode: 'UW' },
                { actioncode: 'REJT', actionname: 'Reject', rolecode: 'UW' },
                {
                    actioncode: 'REFSALE',
                    actionname: 'Refer to Sales',
                    rolecode: 'UW',
                },
            ],
        },
        {
            wfrequestid: wfrequestid + 1,
            wfrequestmaster: {
                currentstatecode: 'REFUW',
                lastactioncategory: 'REFUW',
                createdby: 'Sales Manager',
                createddate: '2026-02-19T10:15:00.000Z',
                activestatus: true,
            },
            allowedactions: [],
        },
        {
            wfrequestid: wfrequestid + 2,
            wfrequestmaster: {
                currentstatecode: 'NEEW',
                lastactioncategory: `${planname} submitted for UW review`,
                createdby: 'System',
                createddate: '2026-02-20T09:00:00.000Z',
                activestatus: true,
            },
            allowedactions: [],
        },
    ]
}

// =============================================================================
// Demo Proposer Prefill
// =============================================================================

/**
 * Build prefilled proposer keyword values for demo mode.
 * Uses the nexusTech company profile for client details.
 */
export function buildDemoProposerData(): Record<string, string> {
    const profile = GTL_DEMO_COMPANIES.nexusTech

    return {
        // RM Detail
        RMEMPID: 'RM-4521',
        RMNAME: 'Vikram Sharma',
        RMCONTACTNO: '+919812345678',
        RMEMAILID: 'vikram.sharma@nvest.in',

        // IMD Detail
        IMDCODE: 'IMD-2087',
        IMDNAME: 'Pinnacle Insurance Brokers Pvt. Ltd.',
        IMDCONTACTPERSONNAME: 'Rajesh Kapoor',
        IMDCONTACTPERSONNUMBER: '+919823456789',
        IMDCONTACTPERSONEMAILID: 'rajesh.kapoor@pinnaclebrokers.in',

        // Client Detail
        PROPOSERNAME: profile.name,
        PROPOSERPAN: profile.pan,
        TYPEOFBUSINESS: profile.businessType,
        INDUSTRYTYPE: profile.industry,
        GROUPCATEGORY: profile.industryCategory,
        GSTNUMBER: '27AABCN1234A1Z5',
        CONTACTPERSONNAME: profile.contactPerson,
        CONTACTPERSONNUMBER: profile.phone,
        CONTACTPERSONEMAIL: profile.email,

        // GST Detail
        GSTSINGLEORMULTIPLE: 'SINGLE',
        GSTNO: '27AABCN1234A1Z5',
        GSTSTATE: 'MAHARASHTRA',

        // Banking Detail
        BANKNAME: 'HDFC Bank',
        ACCOUNTNUMBER: '50100123456789',
        IFSCCODE: 'HDFC0001234',
        ACCOUNTTYPE: 'CURRENT',
    }
}

// =============================================================================
// Public Builders
// =============================================================================

/**
 * Build a mock validateAndCalculate response.
 * Returns PR in flat format { KEY: { '0': value } } matching what
 * useUWReviewState.handleRecalculate expects, plus FORMULA.FORMULADETAIL
 * so cover metadata propagates correctly.
 */
export function buildDemoCalcResponse(
    companyKey?: GTLDemoCompanyKey,
    overwriteValues?: Array<{ keyword: string; refkey: string; value: number }>
) {
    const key = companyKey || 'nexusTech'
    const variantOutput = buildVariantOutput(key, 'standard')

    // Apply any overwrite values (simulates backend recalculation)
    if (overwriteValues) {
        for (const ow of overwriteValues) {
            if (ow.keyword in variantOutput) {
                variantOutput[ow.keyword] = ow.value
            }
        }
        // Recalculate dependent totals
        const addonKeys = [
            'ADB_PREM',
            'ATPD_PREM',
            'CI_PREM',
            'TI_PREM',
            'WOP_PREM',
            'SPOUSECOVER_PREM',
            'CHILDEDU_PREM',
        ]
        variantOutput.ADDON_TOTAL_PREM = addonKeys.reduce(
            (s, k) => s + (variantOutput[k] || 0),
            0
        )

        // Recalculate risk loading premiums from rates × base premium
        const basePrem = variantOutput.BASEGTL_PREM || variantOutput.BASIC_PREM
        const riskRateKeys = [
            {
                rate: 'OCCUPATION_LOADING_RATE',
                prem: 'OCCUPATION_LOADING_PREM',
            },
            { rate: 'AGE_LOADING_RATE', prem: 'AGE_LOADING_PREM' },
            { rate: 'GROUP_SIZE_RATE', prem: 'GROUP_SIZE_PREM' },
            { rate: 'INDUSTRY_RATE', prem: 'INDUSTRY_PREM' },
            { rate: 'CLAIMS_EXPERIENCE_RATE', prem: 'CLAIMS_EXPERIENCE_PREM' },
            { rate: 'FCL_LOADING_RATE', prem: 'FCL_LOADING_PREM' },
            { rate: 'ADDLOADDISC_RATE', prem: 'ADDLOADDISC_PREM' },
        ]
        for (const { rate, prem } of riskRateKeys) {
            if (rate in variantOutput) {
                variantOutput[prem] = Math.round(basePrem * variantOutput[rate])
            }
        }

        // Recalculate commercial premiums from rates × risk premium
        const riskTotal = riskRateKeys.reduce(
            (s, { prem }) => s + (variantOutput[prem] || 0),
            0
        )
        const riskPrem = basePrem + variantOutput.ADDON_TOTAL_PREM + riskTotal
        variantOutput.RISK_PREM = riskPrem
        const commercialKeys = [
            { rate: 'BROKERAGE_RATE', prem: 'BROKERAGE_PREM' },
            { rate: 'REINSURANCE_RATE', prem: 'REINSURANCE_PREM' },
            { rate: 'ADMIN_EXPENSE_RATE', prem: 'ADMIN_EXPENSE_PREM' },
            { rate: 'PROFIT_MARGIN_RATE', prem: 'PROFIT_MARGIN_PREM' },
        ]
        for (const { rate, prem } of commercialKeys) {
            if (rate in variantOutput) {
                variantOutput[prem] = Math.round(riskPrem * variantOutput[rate])
            }
        }
        const commercialTotal = commercialKeys.reduce(
            (s, { prem }) => s + (variantOutput[prem] || 0),
            0
        )
        const grossPrem = riskPrem + commercialTotal
        variantOutput.GROSS_PREM = grossPrem
        variantOutput.FINAL_PREM = grossPrem
        variantOutput.TOTAL_PREM_BEFORE_TAX = grossPrem
        variantOutput.TAX_AMOUNT = Math.round(
            grossPrem * variantOutput.GST_RATE
        )
        variantOutput.GST = variantOutput.TAX_AMOUNT
        variantOutput.PREMIUM_WITH_TAX = grossPrem + variantOutput.TAX_AMOUNT

        // Update method premiums
        variantOutput.RATEPERMILLE_PREM_EXCL_GST = grossPrem
        if (variantOutput.AGEBANDRATING_PREM_EXCL_GST > 0) {
            variantOutput.AGEBANDRATING_PREM_EXCL_GST = Math.round(
                grossPrem * 0.967
            )
        }
    }

    const flatPR = buildOutputPR(variantOutput)

    return {
        response: {
            PR: flatPR,
            FORMULA: { FORMULADETAIL: buildFormulaMetadata(key, 'standard') },
        },
    }
}

// =============================================================================
// Extended Demo Workspace Data (30+ quotation groups)
// =============================================================================

const EXTENDED_COMPANIES: Array<{
    name: string
    pan: string
    industry: string
    lives: number
    totalsa: number
    businesstype: string
    status: string
    daysAgo: number
}> = [
    {
        name: 'Reliance Digital Solutions',
        pan: 'AABCR1001A',
        industry: 'IT',
        lives: 3200,
        totalsa: 12800000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 0,
    },
    {
        name: 'Tata Steel Workers Union',
        pan: 'AABCT2002B',
        industry: 'MANUFACTURING',
        lives: 12000,
        totalsa: 6000000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 1,
    },
    {
        name: 'Wipro Technologies Ltd.',
        pan: 'AABCW3003C',
        industry: 'IT',
        lives: 5500,
        totalsa: 22000000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 1,
    },
    {
        name: 'HDFC Bank Staff Association',
        pan: 'AABCH4004D',
        industry: 'BFSI',
        lives: 8500,
        totalsa: 42500000000,
        businesstype: 'ROLLOVER',
        status: 'ACTV',
        daysAgo: 2,
    },
    {
        name: 'Larsen & Toubro Construction',
        pan: 'AABCL5005E',
        industry: 'CONSTRUCTION',
        lives: 15000,
        totalsa: 7500000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 2,
    },
    {
        name: 'Infosys BPO Services',
        pan: 'AABCI6006F',
        industry: 'IT',
        lives: 4800,
        totalsa: 19200000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 3,
    },
    {
        name: 'Adani Ports & Logistics',
        pan: 'AABCA7007G',
        industry: 'LOGISTICS',
        lives: 6200,
        totalsa: 3100000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 3,
    },
    {
        name: 'Bajaj Finserv Employees',
        pan: 'AABCB8008H',
        industry: 'BFSI',
        lives: 2800,
        totalsa: 14000000000,
        businesstype: 'ROLLOVER',
        status: 'ACTV',
        daysAgo: 4,
    },
    {
        name: 'Mahindra & Mahindra Auto',
        pan: 'AABCM9009I',
        industry: 'AUTOMOBILE',
        lives: 9500,
        totalsa: 4750000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 5,
    },
    {
        name: 'HCL Technologies Ltd.',
        pan: 'AABCH1010J',
        industry: 'IT',
        lives: 7200,
        totalsa: 28800000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 5,
    },
    {
        name: 'ICICI Prudential Team',
        pan: 'AABCI1111K',
        industry: 'BFSI',
        lives: 1500,
        totalsa: 9000000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 6,
    },
    {
        name: 'Ultratech Cement Corp.',
        pan: 'AABCU1212L',
        industry: 'MANUFACTURING',
        lives: 4200,
        totalsa: 2100000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 7,
    },
    {
        name: 'Sun Pharma Laboratories',
        pan: 'AABCS1313M',
        industry: 'PHARMA',
        lives: 3800,
        totalsa: 15200000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 7,
    },
    {
        name: 'JSW Steel Limited',
        pan: 'AABCJ1414N',
        industry: 'MANUFACTURING',
        lives: 11000,
        totalsa: 5500000000,
        businesstype: 'ROLLOVER',
        status: 'ACTV',
        daysAgo: 8,
    },
    {
        name: 'Tech Mahindra Global',
        pan: 'AABCT1515O',
        industry: 'IT',
        lives: 6800,
        totalsa: 27200000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 9,
    },
    {
        name: 'Godrej Properties Staff',
        pan: 'AABCG1616P',
        industry: 'REALESTATE',
        lives: 1800,
        totalsa: 7200000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 10,
    },
    {
        name: 'Maruti Suzuki Workers',
        pan: 'AABCM1717Q',
        industry: 'AUTOMOBILE',
        lives: 14000,
        totalsa: 7000000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 11,
    },
    {
        name: 'Axis Bank Employees',
        pan: 'AABCA1818R',
        industry: 'BFSI',
        lives: 5200,
        totalsa: 26000000000,
        businesstype: 'ROLLOVER',
        status: 'ACTV',
        daysAgo: 12,
    },
    {
        name: 'DLF Construction Group',
        pan: 'AABCD1919S',
        industry: 'CONSTRUCTION',
        lives: 7800,
        totalsa: 3900000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 13,
    },
    {
        name: 'Biocon Life Sciences',
        pan: 'AABCB2020T',
        industry: 'PHARMA',
        lives: 2200,
        totalsa: 8800000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 14,
    },
    {
        name: 'Hindalco Industries',
        pan: 'AABCH2121U',
        industry: 'MANUFACTURING',
        lives: 9200,
        totalsa: 4600000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 15,
    },
    {
        name: 'Kotak Mahindra Group',
        pan: 'AABCK2222V',
        industry: 'BFSI',
        lives: 3600,
        totalsa: 18000000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 16,
    },
    {
        name: 'Cipla Pharma Ltd.',
        pan: 'AABCC2323W',
        industry: 'PHARMA',
        lives: 4100,
        totalsa: 16400000000,
        businesstype: 'ROLLOVER',
        status: 'ACTV',
        daysAgo: 17,
    },
    {
        name: 'NTPC Power Plant Staff',
        pan: 'AABCN2424X',
        industry: 'ENERGY',
        lives: 6500,
        totalsa: 3250000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 18,
    },
    {
        name: 'Mindtree IT Services',
        pan: 'AABCM2525Y',
        industry: 'IT',
        lives: 4500,
        totalsa: 18000000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 19,
    },
    {
        name: 'SAIL Steel Authority',
        pan: 'AABCS2626Z',
        industry: 'MANUFACTURING',
        lives: 18000,
        totalsa: 9000000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 20,
    },
    {
        name: 'Max Life Insurance Staff',
        pan: 'AABCM2727A',
        industry: 'BFSI',
        lives: 2100,
        totalsa: 10500000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 21,
    },
    {
        name: 'Shapoorji Pallonji Const.',
        pan: 'AABCS2828B',
        industry: 'CONSTRUCTION',
        lives: 8800,
        totalsa: 4400000000,
        businesstype: 'ROLLOVER',
        status: 'ACTV',
        daysAgo: 22,
    },
    {
        name: 'Asian Paints Employees',
        pan: 'AABCA2929C',
        industry: 'MANUFACTURING',
        lives: 3400,
        totalsa: 13600000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 23,
    },
    {
        name: 'Zomato Delivery Partners',
        pan: 'AABCZ3030D',
        industry: 'LOGISTICS',
        lives: 25000,
        totalsa: 12500000000,
        businesstype: 'NEWBUSINESS',
        status: 'ACTV',
        daysAgo: 24,
    },
    {
        name: 'Dr. Reddys Laboratories',
        pan: 'AABCD3131E',
        industry: 'PHARMA',
        lives: 2900,
        totalsa: 11600000000,
        businesstype: 'RENEWAL',
        status: 'ACTV',
        daysAgo: 25,
    },
    {
        name: 'Vedanta Mining Corp.',
        pan: 'AABCV3232F',
        industry: 'MINING',
        lives: 7500,
        totalsa: 3750000000,
        businesstype: 'ROLLOVER',
        status: 'ACTV',
        daysAgo: 26,
    },
]

function getDemoDate(daysAgo: number): string {
    const d = new Date('2026-02-24T10:30:00.000Z')
    d.setDate(d.getDate() - daysAgo)
    return d.toISOString()
}

// =============================================================================
// Extended Company Input Builder (enriched from nexusTech base)
// =============================================================================

function buildExtendedInputData(
    company: (typeof EXTENDED_COMPANIES)[number],
    livesMultiplier: number
): Record<string, unknown> {
    const ntOutput = COMPANY_OUTPUTS.nexusTech
    const ntDemography = COMPANY_DEMOGRAPHY.nexusTech

    const DEMOGRAPHYDETAILS = ntDemography.map((row) => ({
        FROMAGEDEMOGRAPHY: row.fromAge,
        TOAGEDEMOGRAPHY: row.toAge,
        SADEMOGRAPHY: row.sumAssured,
        COUNTOFMEMBERS: Math.round(row.count * livesMultiplier),
        OCCUPATIONCLASS: row.occupationClass,
    }))

    const flags: Record<string, string> = {}
    for (const code of ALL_COVER_CODES) {
        flags[`${code}_FLAG`] = 'Y'
    }

    return {
        PROPOSERNAME: company.name,
        CONTACTPERSONNAME: 'Contact Person',
        PROPOSEREMAIL: 'contact@demo.com',
        PROPOSERCONTACTNUM: '+919900000000',
        EFFECTIVEDATE: '2026-04-01',
        POLICYSTARTDATE: '2026-04-01',
        POLICYENDDATE: '2027-03-31',
        TOTAL_LIVES: company.lives,
        TOTAL_SA: company.totalsa,
        AVG_SALARY:
            company.lives > 0 ? Math.round(company.totalsa / company.lives) : 0,
        SATYPE: 'MULTIPLESAL',
        SAMULTIPLIER: 3,
        FUNDINGTYPE: 'NONCONTRIBUTORY',
        BUSINESSTYPE: company.businesstype,
        TYPEOFBUSINESS: company.businesstype,
        INDUSTRYTYPE: company.industry,
        INDUSTRYCATEGORY: 'PREFERRED',
        SCHEMETYPE: 'EMPLOYEREMPLOYEE',
        FREECOVERLIMIT: 10000000,
        DEMOGRAPHYDETAILS,
        ...flags,
        BASE_RATE_PER_MILLE: ntOutput.BASE_RATE_PER_MILLE,
        BLENDING_ENABLED: 'N',
        BLEND_RATEPERMILLE_WT: 100,
        BLEND_AGEBAND_WT: 0,
        BLEND_EXPERIENCE_WT: 0,
        BLEND_OCCUPATION_WT: 0,
    }
}

// =============================================================================
// Quotation Group Builders
// =============================================================================

/**
 * Build 36 mock quotation groups for workspace listing.
 * First 4 are the original detailed companies, remaining are extended.
 */
export function buildDemoQuotationGroups() {
    const profiles = getCompanyProfiles()
    const baseGroups = profiles.map((profile, i) => {
        const key = COMPANY_KEYS[i]
        const ids = DEMO_GROUPS[key]
        return {
            quotationgroupid: ids.quotationgroupid,
            groupname: profile.name,
            companyname: profile.name,
            pan: profile.pan,
            industry: profile.industry,
            lives: profile.lives,
            totalsa: profile.totalSA,
            businesstype: profile.businessType,
            status: 'ACTV',
            addeddate: DEMO_TS,
            updateddate: DEMO_TS,
            lob: 'LIFE',
            sublob: 'GTL',
            productid: 27019,
            quotationcount: 3,
        }
    })

    const extendedGroups = EXTENDED_COMPANIES.map((company, i) => {
        const idx = i + 5
        return {
            quotationgroupid: `QG_DEMO_${9000 + idx}`,
            groupname: company.name,
            companyname: company.name,
            pan: company.pan,
            industry: company.industry,
            lives: company.lives,
            totalsa: company.totalsa,
            businesstype: company.businesstype,
            status: company.status,
            addeddate: getDemoDate(company.daysAgo),
            updateddate: getDemoDate(company.daysAgo),
            lob: 'LIFE',
            sublob: 'GTL',
            productid: 27019,
            quotationcount: 1,
        }
    })

    return [...baseGroups, ...extendedGroups]
}

/**
 * Build plan-level quotation list for a specific group (used by UW review).
 * Returns 3 plan quotations for original companies, 1 for extended.
 */
export function buildDemoGroupQuotations(groupId: string) {
    // Original 4 companies → 3 plans each
    const origKey = COMPANY_KEYS.find(
        (k) => DEMO_GROUPS[k].quotationgroupid === groupId
    )
    if (origKey) {
        const profile = GTL_DEMO_COMPANIES[origKey]
        const groupid = DEMO_GROUPS[origKey].quotationgroupid
        return PLAN_VARIANTS[origKey].map((plan) => ({
            quotationid: plan.quotationid,
            quotationgroupid: groupid,
            quotationrefno: plan.refno,
            planname: plan.planname,
            status: 'CALCULATED',
            quotationtype: 'PLAN',
            lob: 'LIFE',
            sublob: 'GTL',
            productid: 27019,
            addeddate: DEMO_TS,
            updateddate: DEMO_TS,
            companyname: profile.name,
            lives: profile.lives,
            totalsa: profile.totalSA,
        }))
    }

    // Extended companies → 1 plan
    const numericPart = groupId.replace('QG_DEMO_', '')
    const extIdx = parseInt(numericPart, 10) - 9005
    const extCompany = EXTENDED_COMPANIES[extIdx]
    if (!extCompany) return []

    return [
        {
            quotationid: `Q_DEMO_${numericPart}`,
            quotationgroupid: groupId,
            quotationrefno: `GTL-DEMO-EXT-${numericPart}`,
            planname: 'Plan A',
            status: 'CALCULATED',
            quotationtype: 'PLAN',
            lob: 'LIFE',
            sublob: 'GTL',
            productid: 27019,
            addeddate: getDemoDate(extCompany.daysAgo),
            updateddate: getDemoDate(extCompany.daysAgo),
            companyname: extCompany.name,
            lives: extCompany.lives,
            totalsa: extCompany.totalsa,
        },
    ]
}

/** Build a single quotation group detail. */
export function buildDemoQuotationGroup(groupId?: string) {
    const key =
        COMPANY_KEYS.find((k) => DEMO_GROUPS[k].quotationgroupid === groupId) ||
        'nexusTech'
    const profile = GTL_DEMO_COMPANIES[key]
    const ids = DEMO_GROUPS[key]

    return {
        quotationgroupid: ids.quotationgroupid,
        groupname: profile.name,
        companyname: profile.name,
        pan: profile.pan,
        industry: profile.industry,
        industrycategory: profile.industryCategory,
        lives: profile.lives,
        avgsalary: profile.avgSalary,
        avgage: profile.avgAge,
        satype: profile.saType,
        samultiplier: profile.saMultiplier,
        totalsa: profile.totalSA,
        freecoverlimit: profile.freeCoverLimit,
        occupationclassmix: profile.occupationClassMix,
        contactperson: profile.contactPerson,
        email: profile.email,
        phone: profile.phone,
        schemetype: profile.schemeType,
        fundingtype: profile.fundingType,
        businesstype: profile.businessType,
        renewalcount: profile.renewalCount,
        status: 'ACTV',
        lob: 'LIFE',
        sublob: 'GTL',
        productid: 27019,
        addeddate: DEMO_TS,
        updateddate: DEMO_TS,
    }
}

// =============================================================================
// Quotation Info Builder (primary rewrite)
// =============================================================================

/**
 * Build full quotation info with rich inputData, flat+nested PR, formula
 * metadata, STP detail, and workflow info.
 * Handles original 4 companies (with plan variants) and extended companies.
 */
export function buildDemoQuotationInfo(quotationId: string) {
    // Resolve to original company + variant
    const resolved = resolveQuotationId(quotationId)
    if (resolved) {
        const {
            companyKey,
            variant,
            planIndex,
            quotationid,
            quotationrefno,
            planname,
        } = resolved
        const groupid = DEMO_GROUPS[companyKey].quotationgroupid
        const wfid = 99000 + COMPANY_KEYS.indexOf(companyKey) * 10 + planIndex
        const variantOutput = buildVariantOutput(companyKey, variant)
        const inputdata = buildDemoInputData(companyKey, variant, variantOutput)
        const flatPR = buildOutputPR(variantOutput)
        const nestedPR = buildNestedRiderPR(variantOutput)
        const mergedPR = { ...flatPR, ...nestedPR }

        return {
            quotationid,
            quotationgroupid: groupid,
            quotationrefno,
            status: 'CALCULATED',
            wfrequestid: wfid,
            wfstatus: 'NEEW',
            stpresult: 'NEEW',
            allowedactions: [
                { actioncode: 'APPR', actionname: 'Approve', rolecode: 'UW' },
                { actioncode: 'REJT', actionname: 'Reject', rolecode: 'UW' },
                {
                    actioncode: 'REFSALE',
                    actionname: 'Refer to Sales',
                    rolecode: 'UW',
                },
            ],
            inputdata,
            outputdata: {
                PR: mergedPR,
                FORMULA: {
                    FORMULADETAIL: buildFormulaMetadata(companyKey, variant),
                },
            },
            // Top-level PR for parseGTLPremiumFromOutput compatibility
            PR: nestedPR,
            workflowinfo: buildDemoWorkflowInfo(planname, wfid),
            stpdetail: buildDemoStpDetail(companyKey),
        }
    }

    // Extended company — derive from quotationId (Q_DEMO_XXXX)
    const numericPart = quotationId.replace('Q_DEMO_', '')
    const extIdx = parseInt(numericPart, 10) - 9005
    const extCompany = EXTENDED_COMPANIES[extIdx]
    const livesMultiplier = extCompany ? extCompany.lives / 2500 : 1

    const fallbackKey: GTLDemoCompanyKey = 'nexusTech'
    const variantOutput = buildVariantOutput(fallbackKey, 'standard')

    // Scale premiums by lives multiplier
    const scaledOutput: Record<string, number> = {}
    for (const [key, value] of Object.entries(variantOutput)) {
        const isPremium =
            key.endsWith('_PREM') ||
            key.endsWith('_PREM_EXCL_GST') ||
            key === 'GST' ||
            key === 'TAX_AMOUNT' ||
            key === 'PREMIUM_WITH_TAX' ||
            key === 'GROSS_PREM' ||
            key === 'TOTAL_PREM_BEFORE_TAX' ||
            key === 'BASIC_PREM' ||
            key === 'PREM_CALC' ||
            key === 'RISK_PREM'
        scaledOutput[key] = isPremium
            ? Math.round(value * livesMultiplier)
            : value
    }
    scaledOutput.TOTAL_SA = extCompany?.totalsa ?? variantOutput.TOTAL_SA
    scaledOutput.TOTAL_LIVES = extCompany?.lives ?? variantOutput.TOTAL_LIVES

    const flatPR = buildOutputPR(scaledOutput)
    const nestedPR = buildNestedRiderPR(scaledOutput)
    const mergedPR = { ...flatPR, ...nestedPR }
    const inputdata = buildExtendedInputData(
        extCompany ?? {
            name: 'Demo Company',
            pan: 'AABCD0000X',
            industry: 'IT',
            lives: 2500,
            totalsa: 10800000000,
            businesstype: 'NEWBUSINESS',
            status: 'ACTV',
            daysAgo: 0,
        },
        livesMultiplier
    )

    const wfid = 99000 + parseInt(numericPart, 10)

    return {
        quotationid: quotationId,
        quotationgroupid: `QG_DEMO_${numericPart}`,
        quotationrefno: `GTL-DEMO-EXT-${numericPart}`,
        status: 'CALCULATED',
        wfrequestid: wfid,
        wfstatus: 'NEEW',
        stpresult: 'NEEW',
        allowedactions: [
            { actioncode: 'APPR', actionname: 'Approve', rolecode: 'UW' },
            { actioncode: 'REJT', actionname: 'Reject', rolecode: 'UW' },
            {
                actioncode: 'REFSALE',
                actionname: 'Refer to Sales',
                rolecode: 'UW',
            },
        ],
        inputdata,
        outputdata: {
            PR: mergedPR,
            FORMULA: {
                FORMULADETAIL: buildFormulaMetadata(fallbackKey, 'standard'),
            },
        },
        PR: nestedPR,
        workflowinfo: buildDemoWorkflowInfo('Plan A', wfid),
        stpdetail: buildDemoStpDetail(fallbackKey),
    }
}

// =============================================================================
// Plan List & Attribute Builders
// =============================================================================

/** Build mock plan list (2 plans per group). */
export function buildDemoPlanList() {
    return [
        {
            quotationid: 'Q_DEMO_PLAN_A',
            planname: 'Standard Plan',
            status: 'CALCULATED',
        },
        {
            quotationid: 'Q_DEMO_PLAN_B',
            planname: 'Enhanced Plan',
            status: 'CALCULATED',
        },
    ]
}

/**
 * Build mock quotation attribute data.
 * CRITICAL: 'CLIENTDETAIL' returns all 3 attribute types (CLIENTDETAIL + RMDETAIL + IMDDETAIL)
 * because useGTLQuotationAttribute only sends attributeTypes?.[0] to the service.
 */
export function buildDemoQuotationAttribute(attributeType: string) {
    switch (attributeType) {
        case 'CLIENTDETAIL':
        case 'RMDETAIL':
        case 'IMDDETAIL': {
            const d = buildDemoProposerData()
            return [
                {
                    attributetype: 'CLIENTDETAIL',
                    quotationdata: JSON.stringify({
                        PROPOSERNAME: d.PROPOSERNAME,
                        PROPOSERPAN: d.PROPOSERPAN,
                        TYPEOFBUSINESS: d.TYPEOFBUSINESS,
                        INDUSTRYTYPE: d.INDUSTRYTYPE,
                        INDUSTRYCATEGORY: d.GROUPCATEGORY,
                        CUSTOMERTYPE: 'CORPORATE',
                        CONTACTPERSONNAME: d.CONTACTPERSONNAME,
                        PROPOSEREMAIL: d.CONTACTPERSONEMAIL,
                        PROPOSERCONTACTNUM: d.CONTACTPERSONNUMBER,
                        PROPOSERBUILDINGNAME: 'Nexus Tower',
                        PROPOSERADDRESSLINE1: 'Bandra Kurla Complex',
                        PROPOSERCITY: 'Mumbai',
                        PROPOSERSTATE: 'Maharashtra',
                        PROPOSERPINCODE: '400051',
                        GSTNUMBER: d.GSTNUMBER,
                        BANKNAME: d.BANKNAME,
                        BANKACCNUMBER: d.ACCOUNTNUMBER,
                        IFSCCODE: d.IFSCCODE,
                    }),
                },
                {
                    attributetype: 'RMDETAIL',
                    quotationdata: JSON.stringify({
                        RMNAME: d.RMNAME,
                        RMEMPID: d.RMEMPID,
                        RMCONTACTNO: d.RMCONTACTNO,
                        RMEMAILID: d.RMEMAILID,
                        PRCHANNEL: 'DIRECT',
                    }),
                },
                {
                    attributetype: 'IMDDETAIL',
                    quotationdata: JSON.stringify({
                        IMDNAME: d.IMDNAME,
                        IMDCODE: d.IMDCODE,
                        IMDTYPE: 'BROKER',
                        IMDCONTACTPERSONNAME: d.IMDCONTACTPERSONNAME,
                        IMDCONTACTPERSONNUMBER: d.IMDCONTACTPERSONNUMBER,
                        IMDCONTACTPERSONEMAILID: d.IMDCONTACTPERSONEMAILID,
                    }),
                },
            ]
        }
        case 'RISKPAGE':
            return [
                {
                    attributetype: 'RISKPAGE',
                    quotationdata: JSON.stringify({
                        policyterm: 1,
                        policytype: 'ANNUAL',
                        satype: 'MULTIPLESAL',
                        samultiplier: 3,
                        occupationclass: 'CLASS1',
                    }),
                },
            ]
        case 'COVERAGE':
            return [
                {
                    attributetype: 'COVERAGE',
                    quotationdata: JSON.stringify({
                        BASEGTL: { enabled: true, sa: 10000000 },
                        ADB: { enabled: true, sa: 10000000 },
                        ATPD: { enabled: true, sa: 5000000 },
                        CI: { enabled: true, sa: 5000000 },
                        TI: { enabled: true, sa: 2000000 },
                        WOP: { enabled: true },
                    }),
                },
            ]
        case 'DEMOGRAPHY':
            return [
                {
                    attributetype: 'DEMOGRAPHY',
                    quotationdata: JSON.stringify([
                        {
                            fromage: 18,
                            toage: 25,
                            lives: 450,
                            totalsa: 1350000000,
                        },
                        {
                            fromage: 26,
                            toage: 35,
                            lives: 1200,
                            totalsa: 3600000000,
                        },
                        {
                            fromage: 36,
                            toage: 45,
                            lives: 600,
                            totalsa: 1800000000,
                        },
                        {
                            fromage: 46,
                            toage: 55,
                            lives: 200,
                            totalsa: 600000000,
                        },
                        {
                            fromage: 56,
                            toage: 60,
                            lives: 50,
                            totalsa: 150000000,
                        },
                    ]),
                },
            ]
        case 'MEMBERDATA': {
            const members = buildDemoMemberData(50)
            return [
                {
                    attributetype: 'MEMBERDATA',
                    data: {
                        MEMBERDATA: members,
                        membercount: 50,
                        uploaded: true,
                    },
                },
            ]
        }
        case 'PREVIOUSPOLICYSECTION': {
            // Bharat Heavy (5-year renewal): ICICI Pru, 7800 lives, ICR 72%, 14 claims
            return [
                {
                    attributetype: 'PREVIOUSPOLICYSECTION',
                    data: {
                        PREVIOUSPOLICYNO: 'ICICI-GTL-2021-78456',
                        PREVINSURERNAME: 'ICICI Prudential Life Insurance',
                        PREVPOLICYSTARTDATE: '2025-04-01',
                        PREVPOLICYENDDATE: '2026-03-31',
                        PREVPOLICYPREMIUM: 9500000,
                        PREVPOLICYLIVES: 7800,
                        PREVPOLICYTOTALSA: 3900000000,
                        PREVPOLICYBASERATE: 3.45,
                        PREVCLAIMRATIO: 72,
                        PREVCLAIMCOUNT: 14,
                        PREVRENEWALCOUNT: 5,
                        PREVEXPIRYACTION: 'RENEWED',
                    },
                },
            ]
        }
        default:
            return []
    }
}

// =============================================================================
// Remaining Builders (unchanged)
// =============================================================================

/** Build all-pass member validation result. */
export function buildDemoMemberValidation() {
    return {
        overallResult: true,
        validatedAt: new Date().toISOString(),
        rules: [
            {
                serialNo: '1',
                validationCode: 'AGE_RANGE',
                message: 'All members within valid age range (18-65)',
                ruleGroup: 'HARDMEMBERDATAVALIDATION' as const,
                result: true,
            },
            {
                serialNo: '2',
                validationCode: 'SA_LIMIT',
                message: 'All member SAs within permissible limits',
                ruleGroup: 'HARDMEMBERDATAVALIDATION' as const,
                result: true,
            },
            {
                serialNo: '3',
                validationCode: 'DUPLICATE_CHECK',
                message: 'No duplicate members found',
                ruleGroup: 'SOFTMEMBERDATAVALIDATION' as const,
                result: true,
            },
        ],
        failedMemberSerials: [],
        softFailCount: 0,
        hardFailCount: 0,
    }
}

/** Build available workflow actions. */
export function buildDemoWorkflowActions() {
    return [
        { actioncode: 'APPR', actionname: 'Approve', rolecode: 'UW' },
        { actioncode: 'REJT', actionname: 'Reject', rolecode: 'UW' },
        { actioncode: 'REFSALE', actionname: 'Refer to Sales', rolecode: 'UW' },
    ]
}

/** Build mock rate table entries. */
export function buildDemoRateTable(): IGTLPlanRateTableEntry[] {
    const ageBands = [
        { from: '18', to: '25', rate: '0.72' },
        { from: '26', to: '35', rate: '0.98' },
        { from: '36', to: '45', rate: '2.15' },
        { from: '46', to: '55', rate: '5.90' },
        { from: '56', to: '60', rate: '9.80' },
        { from: '61', to: '65', rate: '16.20' },
    ]

    return ageBands.map((band) => ({
        ratecategory: `${band.from}-${band.to}`,
        baseorincrement: 'BASE',
        covercode: 'BASEGTL',
        basisofrating: 'AGEBANDWISE',
        rateunit: 'PERMILLE',
        ratevalue: band.rate,
        metadata: JSON.stringify({ fromage: band.from, toage: band.to }),
    }))
}
