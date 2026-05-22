/**
 * useMandatoryValidation — validates mandatory fields for CRC QuotationWizard
 *
 * The old BaseQuoteWizard used DOM-based validation (scanning [data-keyword] elements).
 * CRC's built-in validation uses getSectionFields(stepSections) which requires
 * step section names to match API keywordsection values exactly — but IC's step
 * definitions use different names (e.g., 'PROPOSERSECTION' vs API 'PROPOSER_INFO').
 *
 * This hook provides a validateStep callback that uses IC's ProductConfigContext
 * to validate only the visible mandatory fields belonging to the current step's
 * sections — matching the old BaseQuoteWizard's per-step behavior.
 */
import { useCallback, useMemo } from 'react'

import type {
    FormValues,
    ValidationResult,
} from '@nvest-solutions/common-react-components'

import { useProductConfig } from '@/context/ProductConfigContext'

/**
 * Maps step IDs to the section names whose fields should be validated on that step.
 * Steps not in this map skip mandatory field validation (e.g., beneficiary, documents).
 */
export type StepSectionsMap = Record<number, string[]>

/**
 * Returns a validateStep function that checks mandatory fields.
 * Wraps any existing LOB-specific validateStep so both run.
 *
 * @param stepSectionsMap — maps step IDs to section names for per-step validation.
 *   Only fields belonging to the current step's sections are validated.
 * @param lobValidateStep — optional LOB-specific validation that runs after mandatory checks.
 */
export function useMandatoryValidation(
    stepSectionsMap?: StepSectionsMap,
    lobValidateStep?: (stepId: number, formData: FormValues) => ValidationResult
) {
    const { config, checkFieldVisibility, getSectionFields } =
        useProductConfig()

    // Pre-build a set of keywords per step from the section map
    const stepKeywordSets = useMemo(() => {
        if (!stepSectionsMap || !config) return null
        const map = new Map<number, Set<string>>()
        for (const [stepIdStr, sections] of Object.entries(stepSectionsMap)) {
            const stepId = Number(stepIdStr)
            const fields = getSectionFields(sections)
            const kwSet = new Set(fields.map((f) => f.keyword))
            map.set(stepId, kwSet)
        }
        return map
    }, [stepSectionsMap, config, getSectionFields])

    const validateStep = useCallback(
        (stepId: number, formData: FormValues): ValidationResult => {
            // 1. Determine which keywords to validate for this step
            const allowedKeywords = stepKeywordSets?.get(stepId)

            // If this step has no section mapping, skip mandatory validation
            // (e.g., beneficiary, documents, payment steps with custom validation)
            if (stepKeywordSets && !allowedKeywords) {
                if (lobValidateStep) {
                    return lobValidateStep(stepId, formData)
                }
                return { valid: true }
            }

            // 2. Check mandatory fields from ProductConfig
            const errors = new Set<string>()

            if (config?.keywords) {
                for (const kw of config.keywords) {
                    if (!kw.ismandatory) continue
                    if (kw.inputoroutput?.toUpperCase() === 'OUTPUT') continue
                    if (kw.parentkeyword) continue
                    if (kw.defaultuibehavior?.toUpperCase() === 'HIDE') continue
                    // Only validate fields belonging to this step's sections
                    if (allowedKeywords && !allowedKeywords.has(kw.keyword))
                        continue
                    if (!checkFieldVisibility(kw.keyword, formData)) continue

                    const value = formData[kw.keyword]
                    if (!value || value.trim() === '') {
                        errors.add(kw.keyword)
                    }
                }
            }

            if (errors.size > 0) {
                const fieldNames = [...errors]
                    .map((keyword) => {
                        const field = config?.keywords?.find(
                            (k) => k.keyword === keyword
                        )
                        return field?.keywordcaption || keyword
                    })
                    .filter(Boolean)
                const message =
                    fieldNames.length > 0
                        ? `Please fill in all required fields (${errors.size} missing): ${fieldNames.join(', ')}`
                        : `Please fill all mandatory fields (${errors.size} remaining)`
                return {
                    valid: false,
                    message,
                    errorFields: errors,
                }
            }

            // 3. Run LOB-specific validation (if provided)
            if (lobValidateStep) {
                return lobValidateStep(stepId, formData)
            }

            return { valid: true }
        },
        [config, checkFieldVisibility, lobValidateStep, stepKeywordSets]
    )

    return validateStep
}
