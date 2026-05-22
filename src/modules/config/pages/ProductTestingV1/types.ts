/**
 * Types for ProductTestingV1 module
 * Most types now come from production components via shared re-exports.
 */

export type { RepeaterRecord } from '@/components/shared/DynamicSectionRenderer'

/**
 * Form data type for RHF — dynamic keyword fields + repeaters sub-object.
 */
export type TestingFormData = Record<string, unknown> & {
    repeaters: Record<string, RepeaterRecord[]>
}

// Re-import for local convenience
import type { RepeaterRecord } from '@/components/shared/DynamicSectionRenderer'
