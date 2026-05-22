import { useMemo } from 'react'

import type { StpRule } from '@/types/stpRules.types'

// =============================================================================
// Types
// =============================================================================

interface IStpEvaluationResponse {
    ruleset: string
    ruleresult: {
        result: boolean
        rulegroup: Array<{
            rulegroup: string
            result: boolean
            metadata?: unknown
            activestatus?: boolean
            validationrules: Array<{
                validationcode: string
                validationresult: boolean
                errormessage?: string
            }>
        }>
    }
}

interface IUseGTLUWStpRulesReturn {
    stpRules: StpRule[]
    stpCount: number
    hasErrors: boolean
    canAutoApprove: boolean
    blockingRules: StpRule[]
}

// =============================================================================
// Helpers
// =============================================================================

function parseSeverity(metadata: unknown): StpRule['severity'] {
    if (!metadata) return 'warning'
    try {
        const parsed =
            typeof metadata === 'string' ? JSON.parse(metadata) : metadata
        if (parsed?.onerror === 'stop') return 'error'
        if (parsed?.severity) return parsed.severity as StpRule['severity']
    } catch {
        /* ignore */
    }
    return 'warning'
}

function parseStpEvaluation(stpEval: IStpEvaluationResponse[]): StpRule[] {
    const rules: StpRule[] = []
    let idCounter = 0

    for (const item of stpEval) {
        const ruleGroups = item.ruleresult?.rulegroup
        if (!ruleGroups) continue

        for (const group of ruleGroups) {
            if (!group.validationrules) continue

            for (const rule of group.validationrules) {
                if (rule.validationresult === false && rule.errormessage) {
                    idCounter += 1
                    rules.push({
                        id: idCounter,
                        code: rule.validationcode,
                        name: rule.errormessage,
                        description: '',
                        severity: parseSeverity(group.metadata),
                        triggered: true,
                        ruleset: item.ruleset,
                    })
                }
            }
        }
    }

    return rules
}

// =============================================================================
// Hook
// =============================================================================

export function useGTLUWStpRules(
    stpEvaluationResponse: IStpEvaluationResponse[] | undefined
): IUseGTLUWStpRulesReturn {
    const stpRules = useMemo<StpRule[]>(() => {
        if (!stpEvaluationResponse || stpEvaluationResponse.length === 0)
            return []
        return parseStpEvaluation(stpEvaluationResponse)
    }, [stpEvaluationResponse])

    const stpCount = stpRules.length
    const hasErrors = stpRules.some((r) => r.severity === 'error')
    const blockingRules = useMemo(
        () => stpRules.filter((r) => r.severity === 'error'),
        [stpRules]
    )
    const canAutoApprove = stpCount === 0

    return { stpRules, stpCount, hasErrors, canAutoApprove, blockingRules }
}
