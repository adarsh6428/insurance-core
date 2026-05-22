/**
 * Shared utilities for parsing API validation results (validationresult array)
 *
 * Used by: quote calculation, endorsement eligibility, STP rules, etc.
 * All APIs that return { validationresult: [{ ruleset, ruleresult: { result, rulegroup } }] }
 * share this structure and can use these utilities.
 */
import type {
    ValidationRule,
    RuleGroup,
    StpDetailItem,
} from '@/types/stpRules.types'

// Re-export types for convenience
export type { ValidationRule, RuleGroup, StpDetailItem }

/** Parsed validation error from a failed rule */
export interface ValidationError {
    code: string
    message: string
    ruleset: string
    rulegroup: string
}

/** A single failed-rule detail (code + human-readable message) */
export interface IFailureDetail {
    code: string
    message: string
}

const INSPECTION_RULESET = 'INSPECTION_RULES'

/** Iterate all non-inspection rulesets and collect failed rules via a mapper */
function extractFailedRules<T>(
    validationResult: StpDetailItem[],
    mapper: (rule: ValidationRule) => T
): T[] {
    const results: T[] = []
    validationResult
        ?.filter((item) => item.ruleset !== INSPECTION_RULESET)
        .forEach((item) => {
            item.ruleresult?.rulegroup?.forEach((group) => {
                group.validationrules?.forEach((rule) => {
                    if (!rule.validationresult && rule.errormessage) {
                        results.push(mapper(rule))
                    }
                })
            })
        })
    return results
}

/**
 * Check if a rule group should continue on error (skip showing errors)
 * Parses the metadata JSON and checks for onerror: "continue"
 */
export function shouldContinueOnError(metadata: unknown): boolean {
    if (!metadata) return false
    try {
        const parsed =
            typeof metadata === 'string' ? JSON.parse(metadata) : metadata
        return parsed?.onerror === 'continue'
    } catch {
        return false
    }
}

/**
 * Check if all validation results passed (every ruleresult.result === true)
 */
export function isValidationPassed(validationResult: StpDetailItem[]): boolean {
    if (!validationResult || validationResult.length === 0) return true
    return validationResult.every((item) => item.ruleresult?.result === true)
}

/**
 * Extract validation errors from validationresult array
 * Collects failed rules (validationresult === false) with error messages
 * Skips rule groups with metadata.onerror = "continue" (e.g. UW referral rules)
 */
export function getValidationErrors(
    validationResult: StpDetailItem[]
): ValidationError[] {
    const errors: ValidationError[] = []

    if (!validationResult) return errors

    validationResult.forEach((item) => {
        item.ruleresult?.rulegroup?.forEach((group) => {
            if (shouldContinueOnError(group.metadata)) return

            group.validationrules?.forEach((rule) => {
                if (rule.validationresult === false && rule.errormessage) {
                    errors.push({
                        code: rule.validationcode,
                        message: rule.errormessage,
                        ruleset: item.ruleset,
                        rulegroup: group.rulegroup,
                    })
                }
            })
        })
    })

    return errors
}

/**
 * Extract ALL validation errors including onerror:"continue" groups.
 * Used as fallback when calculation returns no premium — those "soft" errors
 * become the explanation for why calculation produced nothing.
 */
export function getAllValidationErrors(
    validationResult: StpDetailItem[]
): ValidationError[] {
    const errors: ValidationError[] = []

    if (!validationResult) return errors

    validationResult.forEach((item) => {
        item.ruleresult?.rulegroup?.forEach((group) => {
            group.validationrules?.forEach((rule) => {
                if (rule.validationresult === false && rule.errormessage) {
                    errors.push({
                        code: rule.validationcode,
                        message: rule.errormessage,
                        ruleset: item.ruleset,
                        rulegroup: group.rulegroup,
                    })
                }
            })
        })
    })

    return errors
}

/**
 * Check if validation result has any errors
 */
export function hasValidationErrors(
    validationResult: StpDetailItem[]
): boolean {
    return getValidationErrors(validationResult).length > 0
}

/**
 * Extract STP result from validationresult array.
 * Returns 'NSTP' if any ruleset has ruleresult.result === false, else 'STP'.
 * Used by Motor, GHI, GTL modules.
 */
export function extractSTPResult(
    validationResult: StpDetailItem[]
): 'STP' | 'NSTP' {
    if (!validationResult || validationResult.length === 0) return 'STP'
    const hasFailure = validationResult.some(
        (item) =>
            item.ruleset !== INSPECTION_RULESET &&
            item.ruleresult?.result === false
    )
    return hasFailure ? 'NSTP' : 'STP'
}

/**
 * Extract all failed rule error messages from validationresult array.
 * Used to display NSTP reasons on the Review step.
 */
export function extractSTPFailureReasons(
    validationResult: StpDetailItem[]
): string[] {
    return extractFailedRules(validationResult, (rule) => rule.errormessage)
}

/** Parsed inspection result from INSPECTION_RULES ruleset */
export interface InspectionResult {
    required: boolean
    type?: 'SELF' | 'THIRDPARTY'
    failureReasons: IFailureDetail[]
}

/**
 * Extract inspection result from INSPECTION_RULES ruleset in validationresult.
 * THIRDPARTY takes precedence over SELF if both rulegroups fail.
 */
export function extractInspectionResult(
    validationResult: StpDetailItem[]
): InspectionResult {
    const none: InspectionResult = { required: false, failureReasons: [] }
    const item = validationResult?.find((i) => i.ruleset === INSPECTION_RULESET)
    if (!item || item.ruleresult?.result !== false) return none

    let type: 'SELF' | 'THIRDPARTY' | undefined
    const failureReasons: IFailureDetail[] = []

    item.ruleresult.rulegroup?.forEach((group) => {
        if (!group.result) {
            const name = group.rulegroup ?? ''
            if (name.includes('THIRDPARTY')) type = 'THIRDPARTY'
            else if (name.includes('SELF') && type !== 'THIRDPARTY')
                type = 'SELF'

            try {
                const meta =
                    typeof group.metadata === 'string'
                        ? JSON.parse(group.metadata)
                        : group.metadata
                if (meta?.scenariofailtype === 'THIRDPARTY') type = 'THIRDPARTY'
                else if (
                    meta?.scenariofailtype === 'SELF' &&
                    type !== 'THIRDPARTY'
                )
                    type = 'SELF'
            } catch {
                /* ignore */
            }

            group.validationrules?.forEach((rule) => {
                if (!rule.validationresult && rule.errormessage) {
                    failureReasons.push({
                        code: rule.validationcode,
                        message: rule.errormessage,
                    })
                }
            })
        }
    })

    return { required: true, type, failureReasons }
}

/**
 * Extract failed rule details (code + message) from validationresult.
 * Motor-specific upgrade over extractSTPFailureReasons (kept for other modules).
 */
export function extractSTPFailureDetails(
    validationResult: StpDetailItem[]
): IFailureDetail[] {
    return extractFailedRules(validationResult, (rule) => ({
        code: rule.validationcode,
        message: rule.errormessage,
    }))
}

/**
 * Get failed rule group names (groups where result === false)
 */
export function getFailedRuleGroups(
    validationResult: StpDetailItem[]
): string[] {
    const failed: string[] = []

    if (!validationResult) return failed

    validationResult.forEach((item) => {
        item.ruleresult?.rulegroup?.forEach((group) => {
            if (!group.result) {
                failed.push(group.rulegroup)
            }
        })
    })

    return failed
}
