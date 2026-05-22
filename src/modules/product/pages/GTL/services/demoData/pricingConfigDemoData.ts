/**
 * GTL Pricing Config Demo Data
 * Realistic actuarial pricing defaults and Buhlmann result for demo mode
 */
import type {
    IGTLPricingConfig,
    IGTLBuhlmannResult,
} from '../../types/gtl.types'

/** Build default pricing configuration matching real actuarial calculator */
export function buildDemoPricingConfig(): IGTLPricingConfig {
    return {
        benefitOption: 'I',
        emr: 1.0,
        retentionLimit: 1000000,
        commissionPercent: 5,
        profitMarginBase: 10,
        profitMarginRider: 10,
        premiumFrequency: 'ANNUAL',
        fixedCostPerPolicy: 25000,
        perMemberExpense: 50,
        stampDutyRate: 0.001,
        uwCostPerFCLMember: 2000,
        nra: 65,
        gstRate: 0.18,
        riLoading: 1.0,
    }
}

/** Build demo Buhlmann credibility result (Z ≈ 0.725, EMR ≈ 1.08) */
export function buildDemoBuhlmannResult(): IGTLBuhlmannResult {
    return {
        methodA: { z: 0.682, label: 'Claims Count Variance' },
        methodB: { z: 0.725, label: 'SA Exposure Variance' },
        methodC: { z: 0.691, label: 'Premium Volume' },
        finalZ: 0.725,
        experienceRate: 1.95,
        tabularRate: 1.8,
        blendedRate: 1.909,
        emr: 1.08,
    }
}
