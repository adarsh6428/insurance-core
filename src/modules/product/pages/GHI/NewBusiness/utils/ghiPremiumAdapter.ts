/**
 * GHI Premium Adapter
 * Bridges GHI's validateAndCalculate API to the shared ParsedPremiumData format.
 *
 * GHI's backend reads from saved quotation attributes — no form data in request body.
 * Response field names differ from standard LOBs (BASE_PREM vs BASEPREMIUM).
 * This adapter calls validateAndCalculate and maps the response accordingly.
 */
import { storage } from '@/hooks/useStorage'
import { validateAndCalculate } from '../../services'
import {
    getCalculationValidationErrors,
    type ParsedPremiumData,
    type QuoteCalculationResponse,
    type CoverageMapItem,
} from '@/services/quoteCalculationService'
import type { IGHIFormData, IGHISTPRule } from '../../types/ghi.types'
import { shouldContinueOnError } from '@/utils/validationResultUtils'

/** Result from calculateGHIPremium including premium data and STP evaluation */
export interface IGHIPremiumCalculationResult {
    premiumData: ParsedPremiumData
    stpResult: 'PASS' | 'FAIL'
    stpFailedRules: IGHISTPRule[]
}

/**
 * Extract STP (UW referral) rules from a calculation response.
 * These are the rule groups where metadata.onerror === "continue" — the ones
 * that getCalculationValidationErrors intentionally skips.
 */
export function extractSTPRulesFromResponse(
    response: QuoteCalculationResponse
): { stpResult: 'PASS' | 'FAIL'; failedRules: IGHISTPRule[] } {
    const failedRules: IGHISTPRule[] = []

    if (!response.response?.validationresult) {
        return { stpResult: 'PASS', failedRules }
    }

    response.response.validationresult.forEach((item) => {
        item.ruleresult?.rulegroup?.forEach((group) => {
            // Only look at UW referral rule groups (onerror: "continue")
            if (!shouldContinueOnError(group.metadata)) return

            group.validationrules?.forEach((rule) => {
                if (rule.validationresult === false && rule.errormessage) {
                    failedRules.push({
                        code: rule.validationcode,
                        message: rule.errormessage,
                        ruleGroup: group.rulegroup,
                        ruleSet: item.ruleset,
                    })
                }
            })
        })
    })

    return {
        stpResult: failedRules.length > 0 ? 'FAIL' : 'PASS',
        failedRules,
    }
}

/**
 * Calculate GHI premium using validateAndCalculate API and map to ParsedPremiumData.
 * Also extracts STP evaluation data from UW referral rules.
 * Reads quotationgroupid/quotationid from formData with storage fallback.
 *
 * @throws Error if quotation group not found or validation fails
 */
export async function calculateGHIPremium(
    formData: IGHIFormData,
    coverageMap?: CoverageMapItem[],
    quotationIdOverride?: string
): Promise<IGHIPremiumCalculationResult> {
    const selectedConfig =
        storage.getData<Record<string, string>>('selectedConfig')
    const groupId =
        formData.quotationgroupid || selectedConfig?.quotationgroupid || ''
    const quotationId =
        quotationIdOverride ||
        formData.quotationid ||
        selectedConfig?.quotationid ||
        ''

    if (!groupId) {
        throw new Error(
            'Quotation group not found. Please save your progress and try again.'
        )
    }

    const response = await validateAndCalculate(groupId, quotationId)
    const result = response.data.response

    // Check validation results using shared parser (handles nested ruleresult -> rulegroup -> validationrules)
    const calcErrors = getCalculationValidationErrors(
        response.data as unknown as QuoteCalculationResponse
    )
    if (calcErrors.length > 0) {
        const messages = calcErrors.map((e) => e.message)
        throw new Error(messages.join('\n') || 'Validation failed')
    }

    // Extract STP data from UW referral rules
    const { stpResult, failedRules: stpFailedRules } =
        extractSTPRulesFromResponse(
            response.data as unknown as QuoteCalculationResponse
        )

    // Map GHI calcoutput.PR to ParsedPremiumData
    if (!result?.calcoutput?.PR) {
        throw new Error('No calculation output received from server')
    }

    const prData = result.calcoutput.PR
    // GHI response uses nested structure: prData[key]?.['0'] for scalar values
    const getValue = (key: string): number => {
        const parsed = parseFloat(String(prData[key]?.['0'] ?? '0'))
        return isNaN(parsed) ? 0 : parsed
    }

    const basePrem = getValue('BASIC_PREM')
    const netPrem = getValue('TOTAL_PREM_BEFORE_TAX')
    const gstAmount = getValue('TAX_AMOUNT')
    const grossPrem = getValue('GROSS_PREM') || netPrem
    // PREMIUM_WITH_TAX may not be populated by GHI backend — fall back to grossPrem
    const finalPrem = getValue('PREMIUM_WITH_TAX') || grossPrem

    const addonPremiums: ParsedPremiumData['addonPremiums'] = []
    if (coverageMap && coverageMap.length > 0) {
        for (const cov of coverageMap) {
            const premium =
                getValue(`${cov.coveragecode}_PREM`) ||
                getValue(`${cov.coveragecode}_PREMIUM`)
            if (premium > 0) {
                addonPremiums.push({
                    code: cov.coveragecode,
                    name: cov.coveragename,
                    premium,
                })
            }
        }
    }
    const totalAddonPremium = addonPremiums.reduce(
        (sum, a) => sum + a.premium,
        0
    )

    return {
        premiumData: {
            basePremium: basePrem,
            addonPremiums,
            totalAddonPremium,
            totalSectionsPremium: 0,
            totalPremium: finalPrem,
            discounts: [],
            totalDiscount: 0,
            netPremium: netPrem,
            taxes: [{ name: 'GST', amount: gstAmount }],
            totalTax: gstAmount,
            stampDuty: 0,
            finalPremium: finalPrem,
            grossPremium: finalPrem,
            totalPayablePremium: finalPrem,
            rawResponse: prData as Record<string, unknown>,
        },
        stpResult,
        stpFailedRules,
    }
}
