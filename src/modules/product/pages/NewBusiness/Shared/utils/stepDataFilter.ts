/**
 * Step Data Filter Utility
 * Filters form data to only include fields belonging to a specific step's sections
 * Used for partial saves (mergeinput: true) to reduce payload size
 */

import type { StepDefinition } from '../components/StepProgressBar'
import type { ProductConfig } from '@/services/productConfig/types'
import { SKIP_FIELDS, filterRepeatersByVisibility } from './apiDataFilter'

/**
 * System/internal fields that should always be included regardless of step
 * These are structural fields, not ProductConfig keywords
 */
const ALWAYS_INCLUDE_FIELDS = new Set([
    'repeaters',
    'claims',
    'locations',
    'coverages',
    'coverageData',
    'sumInsuredItems',
    'documents',
])

/**
 * Wizard metadata structure for tracking save state
 */
export interface WizardMeta {
    /** Step that was just saved/completed */
    lastSavedStep: number
    /** Stable step key (e.g. 'proposer', 'plansManager') — survives step renumbering */
    lastSavedStepKey?: string
    /** ISO timestamp of last save */
    lastSavedAt: string
}

/**
 * Get form data filtered to only include fields belonging to a step's sections
 *
 * @param formData - Full form data object
 * @param step - Step definition with sections array
 * @param productConfig - ProductConfig with keywords
 * @returns Filtered form data containing only step's fields + system fields
 *
 * @example
 * // Step with sections defined
 * const proposerStep = { id: 1, sections: ['PROPOSERDETAILS'] };
 * const stepData = getStepFormData(formData, proposerStep, productConfig);
 * // Returns only proposer fields + system fields
 *
 * @example
 * // Step without sections (full save)
 * const reviewStep = { id: 7, sections: [] };
 * const stepData = getStepFormData(formData, reviewStep, productConfig);
 * // Returns all data (filtered by visibility)
 */
export function getStepFormData(
    formData: Record<string, unknown>,
    step: StepDefinition,
    productConfig: ProductConfig | null,
    checkFieldVisibility?: (
        keyword: string,
        formValues: Record<string, string>
    ) => boolean
): Record<string, unknown> {
    // No sections defined = full save (backward compatible)
    if (!step.sections || step.sections.length === 0) {
        return formData
    }

    // No productConfig = can't filter, return all
    if (!productConfig) {
        return formData
    }

    // Build set of keywords belonging to this step's sections
    const stepKeywords = new Set<string>()
    productConfig.keywords.forEach((kw) => {
        if (step.sections!.includes(kw.keywordsection)) {
            stepKeywords.add(kw.keyword)
        }
    })

    // Filter formData to only include:
    // 1. Fields belonging to step's sections
    // 2. System/structural fields (always included)
    // 3. Skip internal state fields
    const filtered: Record<string, unknown> = {}

    Object.entries(formData).forEach(([key, value]) => {
        // Skip internal state fields
        if (SKIP_FIELDS.includes(key)) {
            return
        }

        // Skip empty values
        if (value === null || value === undefined || value === '') {
            return
        }

        // Always include system/structural fields
        if (ALWAYS_INCLUDE_FIELDS.has(key)) {
            // Filter repeater child fields by visibility (same as filterFormDataForApi)
            if (
                key === 'repeaters' &&
                checkFieldVisibility &&
                typeof value === 'object' &&
                value !== null
            ) {
                filtered[key] = filterRepeatersByVisibility(
                    value as Record<string, Array<Record<string, string>>>,
                    formData as unknown as Record<string, string>,
                    checkFieldVisibility
                )
                return
            }
            filtered[key] = value
            return
        }

        // Include if keyword belongs to step's sections
        if (stepKeywords.has(key)) {
            filtered[key] = value
        }
    })

    return filtered
}

/**
 * Create wizard metadata object for save
 */
export function createWizardMeta(stepId: number, stepKey?: string): WizardMeta {
    return {
        lastSavedStep: stepId,
        ...(stepKey ? { lastSavedStepKey: stepKey } : {}),
        lastSavedAt: new Date().toISOString(),
    }
}

/**
 * Check if a step has sections defined (for partial save)
 */
export function stepHasSections(step: StepDefinition): boolean {
    return Array.isArray(step.sections) && step.sections.length > 0
}
