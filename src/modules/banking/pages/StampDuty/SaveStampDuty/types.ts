/**
 * SaveStampDuty Types
 */

export type { StampDutyFormData as FormData } from './schema'

export type ValidityStatus = {
    status: 'active' | 'expired' | 'pending'
    label: string
    color: string
} | null
