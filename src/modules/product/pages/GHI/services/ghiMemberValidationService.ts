/**
 * GHI Member Validation Service
 * Handles ValidateMemberData API and response parsing
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { GHI_PRODUCT } from '../constants/ghi'
import { getGHIProductParams } from './ghiServiceUtils'
import { getUser } from '@/store/authStore'
import { logger } from '@/utils'
import type { AxiosResponse } from 'axios'
import type {
    IMemberValidationResult,
    IMemberValidationRule,
} from '../types/ghi.types'

// ============================================================================
// Types
// ============================================================================

interface ValidateMemberDataRequest {
    companycode: string
    userid?: string
    quotationid: string
    quotationgroupid: string
    productid: number
    lob: string
    sublob: string
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Call ValidateMemberData API to validate uploaded member data against rules
 */
export async function validateMemberData(
    quotationid: string,
    quotationgroupid: string
): Promise<AxiosResponse> {
    const request: ValidateMemberDataRequest = {
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
        quotationid,
        quotationgroupid,
        productid: getGHIProductParams().productid,
        lob: GHI_PRODUCT.LOB,
        sublob: GHI_PRODUCT.SUBLOB,
    }

    return apiClient.post(API_ENDPOINTS.GHI.VALIDATE_MEMBER_DATA, request, {
        suppressToast: true,
    })
}

/**
 * Fetch persisted member quotation data (with validation results)
 */
export async function getMemberQuotationData(
    quotationid: string
): Promise<AxiosResponse> {
    return apiClient.post(API_ENDPOINTS.GHI.GET_MEMBER_QUOTATION, {
        quotationid,
        companycode: getSelectedConfig().companycode,
    })
}

// ============================================================================
// Response Parser
// ============================================================================

/**
 * Parse the backend biruleevaluationresponse into IMemberValidationResult
 *
 * Response structure:
 *   response.biruleevaluationresponse.validationresult[]
 *     .ruleresult.rulegroup[]
 *       .validationrules[]
 *         { validationcode, validationresult (bool), errormessage, addlresponsetags }
 */
export function parseMemberValidationResponse(
    response: unknown
): IMemberValidationResult {
    const rules: IMemberValidationRule[] = []
    const failedSerials = new Set<string>()
    let softFailCount = 0
    let hardFailCount = 0

    try {
        const resp = response as Record<string, unknown>

        // Navigate to validation result — try multiple paths
        const biResponse = resp?.biruleevaluationresponse ?? resp
        const biResp = biResponse as Record<string, unknown>
        const validationResults = (biResp?.validationresult ??
            biResp?.validationResult ??
            []) as Array<Record<string, unknown>>

        for (const ruleset of validationResults) {
            // Skip the combined MEMBERDATAVALIDATION ruleset — it duplicates
            // the standalone SOFT/HARD rulesets and would double-count failures
            const rulesetName = String(ruleset.ruleset || '')
            if (rulesetName === 'MEMBERDATAVALIDATION') continue

            const ruleResult = ruleset.ruleresult as
                | Record<string, unknown>
                | undefined
            if (!ruleResult) continue

            const ruleGroups = (ruleResult.rulegroup ?? []) as Array<
                Record<string, unknown>
            >

            for (const group of ruleGroups) {
                const groupName = String(group.rulegroup || '')
                const isSoft = groupName === 'SOFTMEMBERDATAVALIDATION'
                const isHard = groupName === 'HARDMEMBERDATAVALIDATION'
                if (!isSoft && !isHard) continue

                const validationRules = (group.validationrules ?? []) as Array<
                    Record<string, unknown>
                >

                for (const rule of validationRules) {
                    const passed = rule.validationresult === true
                    if (passed) continue // Only track failures

                    const validationCode = String(rule.validationcode || '')
                    const message = String(
                        rule.errormessage || rule.message || validationCode
                    )

                    // Extract serial numbers from addlresponsetags or errormessage
                    const serials = extractSerialNumbers(rule)

                    for (const serial of serials.length > 0
                        ? serials
                        : ['UNKNOWN']) {
                        rules.push({
                            serialNo: serial,
                            validationCode,
                            message,
                            ruleGroup: (isSoft
                                ? 'SOFTMEMBERDATAVALIDATION'
                                : 'HARDMEMBERDATAVALIDATION') as IMemberValidationRule['ruleGroup'],
                            result: false,
                        })

                        if (serial !== 'UNKNOWN') failedSerials.add(serial)
                    }

                    if (isSoft) softFailCount++
                    if (isHard) hardFailCount++
                }
            }
        }
    } catch (error) {
        logger.error('GHI', 'Failed to parse member validation response', error)
    }

    return {
        overallResult: rules.length === 0,
        validatedAt: new Date().toISOString(),
        rules,
        failedMemberSerials: Array.from(failedSerials),
        softFailCount,
        hardFailCount,
    }
}

/**
 * Extract serial numbers from a validation rule's additional response tags
 */
function extractSerialNumbers(rule: Record<string, unknown>): string[] {
    const serials: string[] = []

    // Try addlresponsetags.SERIALNO (comma-separated)
    const addlTags = rule.addlresponsetags as
        | Record<string, unknown>
        | undefined
    if (addlTags?.SERIALNO) {
        const raw = String(addlTags.SERIALNO)
        serials.push(
            ...raw
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
        )
    }

    // Try parsing errormessage as JSON to find SERIALNO
    if (serials.length === 0 && rule.errormessage) {
        try {
            const parsed = JSON.parse(String(rule.errormessage))
            if (parsed.SERIALNO) {
                const raw = String(parsed.SERIALNO)
                serials.push(
                    ...raw
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                )
            }
        } catch {
            logger.debug(
                'GHI',
                'errormessage is not JSON, skipping serial extraction'
            )
        }
    }

    return serials
}
