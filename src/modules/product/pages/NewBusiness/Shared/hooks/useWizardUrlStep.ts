/**
 * useWizardUrlStep — Syncs wizard step with URL query parameter
 *
 * Reads `?step=N` from URL on mount → returns as initialStep.
 * Provides onStepChange callback that updates URL when step changes.
 * Supports browser back/forward button navigation.
 *
 * Usage:
 *   const { initialStep, onStepChange } = useWizardUrlStep()
 *   <QuotationWizard initialStep={initialStep} onStepChange={onStepChange} ... />
 */
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

interface UseWizardUrlStepResult {
    /** Initial step ID parsed from URL (undefined if no ?step param) */
    initialStep: number | undefined
    /** Callback to update URL when step changes */
    onStepChange: (stepId: number) => void
}

export function useWizardUrlStep(): UseWizardUrlStepResult {
    const [searchParams, setSearchParams] = useSearchParams()

    // Parse initial step from URL on mount
    const [initialStep] = useState<number | undefined>(() => {
        const stepParam = searchParams.get('step')
        if (stepParam) {
            const parsed = parseInt(stepParam, 10)
            return isNaN(parsed) ? undefined : parsed
        }
        return undefined
    })

    // Update URL when step changes
    const onStepChange = useCallback(
        (stepId: number) => {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev)
                    next.set('step', String(stepId))
                    return next
                },
                { replace: true }
            )
        },
        [setSearchParams]
    )

    return { initialStep, onStepChange }
}
