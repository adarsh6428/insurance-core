/**
 * GTL Member Validation Service
 * API-based member validation with hard/soft rules
 */
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'

import { getGTLDemoMode } from '../store/gtlDemoStore'
import type {
    IGTLMemberValidationResult,
    IGTLMemberValidationRule,
} from '../types/gtl.types'

import { buildDemoMemberValidation } from './demoData/quotationDemoData'
import { getGTLProductParams } from './gtlServiceUtils'

/** Validate member data via API */
export async function validateMemberData(
    quotationgroupid: string,
    quotationid: string
): Promise<IGTLMemberValidationResult> {
    if (getGTLDemoMode()) {
        return buildDemoMemberValidation() as IGTLMemberValidationResult
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.VALIDATE_MEMBER_DATA,
        {
            ...params,
            quotationgroupid,
            quotationid,
        }
    )

    return parseMemberValidationResponse(response.data)
}

/** Get member quotation data */
export async function getMemberQuotationData(
    quotationgroupid: string,
    quotationid: string
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return []
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_MEMBER_QUOTATION,
        {
            ...params,
            quotationgroupid,
            quotationid,
        }
    )
    return response.data
}

/** Parse the member validation API response */
export function parseMemberValidationResponse(
    data: unknown
): IGTLMemberValidationResult {
    const responseData = data as Record<string, unknown>
    const rules: IGTLMemberValidationRule[] = []
    const failedSerials: string[] = []
    let softFail = 0
    let hardFail = 0

    const validationResults = (responseData?.validationresults || []) as Array<
        Record<string, unknown>
    >

    for (const item of validationResults) {
        const rule: IGTLMemberValidationRule = {
            serialNo: String(item.serialno || ''),
            validationCode: String(item.validationcode || ''),
            message: String(item.message || ''),
            ruleGroup:
                item.rulegroup === 'HARDMEMBERDATAVALIDATION'
                    ? 'HARDMEMBERDATAVALIDATION'
                    : 'SOFTMEMBERDATAVALIDATION',
            result: Boolean(item.result),
        }

        rules.push(rule)

        if (!rule.result) {
            if (rule.ruleGroup === 'HARDMEMBERDATAVALIDATION') {
                hardFail++
            } else {
                softFail++
            }
            if (rule.serialNo && !failedSerials.includes(rule.serialNo)) {
                failedSerials.push(rule.serialNo)
            }
        }
    }

    return {
        overallResult: hardFail === 0,
        validatedAt: new Date().toISOString(),
        rules,
        failedMemberSerials: failedSerials,
        softFailCount: softFail,
        hardFailCount: hardFail,
    }
}
