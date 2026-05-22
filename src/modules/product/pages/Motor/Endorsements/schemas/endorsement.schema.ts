/**
 * endorsement.schema.ts
 * Zod schemas for all 13 endorsement types.
 * Types are inferred — never hand-written.
 */
import { z } from 'zod'

import type { MotorEndorsementType } from '../../types/motor.types'

// ─── Per-type schemas ─────────────────────────────────────────────────────────

export const addressChangeSchema = z.object({
    newAddress: z
        .string()
        .trim()
        .min(5, 'Address must be at least 5 characters'),
    newCity: z.string().trim().min(1, 'City is required'),
    newState: z.string().trim().min(1, 'State is required'),
    newPincode: z.string().regex(/^\d{6}$/, 'Must be a valid 6-digit pincode'),
})

export const nameChangeSchema = z.object({
    correctedName: z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters'),
    reason: z.enum(['SPELLING_ERROR', 'LEGAL_CHANGE', 'OTHER'], {
        errorMap: () => ({ message: 'Please select a reason' }),
    }),
})

export const nomineeChangeSchema = z.object({
    nomineeName: z.string().trim().min(2, 'Nominee name is required'),
    relationship: z.enum(['SPOUSE', 'PARENT', 'CHILD', 'SIBLING', 'OTHER'], {
        errorMap: () => ({ message: 'Please select a relationship' }),
    }),
    nomineeDOB: z.string().min(1, 'Date of birth is required'),
    sharePercentage: z.coerce
        .number()
        .min(1, 'Share must be at least 1%')
        .max(100, 'Share cannot exceed 100%'),
})

export const idvRevisionSchema = z.object({
    newIDV: z.coerce
        .number()
        .min(500000, 'Minimum IDV is ₹5,00,000')
        .max(900000, 'Maximum IDV is ₹9,00,000'),
    reason: z.string().optional(),
})

export const ncbCorrectionSchema = z.object({
    correctedNCB: z.enum(['0', '20', '25', '35', '45', '50'], {
        errorMap: () => ({ message: 'Please select a valid NCB rate' }),
    }),
})

export const addOnChangeSchema = z.object({
    activeAddOns: z.array(z.string()),
})

export const coverTypeChangeSchema = z.object({
    newCoverType: z.enum(['PACKAGE', 'BUNDLED', 'LIABILITY', 'SAOD'], {
        errorMap: () => ({ message: 'Please select a cover type' }),
    }),
})

const hypothecationBaseSchema = z.object({
    bankName: z.string().trim().min(2, 'Bank name is required'),
    branchName: z.string().trim().min(2, 'Branch name is required'),
    loanAccountNo: z.string().trim().min(5, 'Loan account number is required'),
    agreementDate: z.string().min(1, 'Agreement date is required'),
    financeCity: z.string().trim().min(2, 'Finance city is required'),
})

export const hypothecationAddSchema = hypothecationBaseSchema
export const hypothecationChangeSchema = hypothecationBaseSchema

export const hypothecationRemoveSchema = z.object({
    removalReason: z
        .string()
        .trim()
        .min(5, 'Please describe the reason (min 5 chars)'),
    nocAcknowledged: z.literal(true, {
        errorMap: () => ({ message: 'NOC confirmation is required' }),
    }),
})

export const vehicleDetailsSchema = z.object({
    newEngineNo: z
        .string()
        .trim()
        .min(5, 'Engine number must be at least 5 characters'),
    newChassisNo: z
        .string()
        .trim()
        .min(10, 'Chassis number must be at least 10 characters'),
    changeReason: z.enum(['CORRECTION', 'REPLACEMENT'], {
        errorMap: () => ({ message: 'Please select a reason' }),
    }),
})

export const cngKitSchema = z.object({
    kitMake: z.string().trim().min(2, 'Kit make is required'),
    kitCapacity: z.coerce
        .number()
        .min(1, 'Capacity must be at least 1 kg')
        .max(50, 'Capacity cannot exceed 50 kg'),
    kitSerialNo: z.string().trim().min(3, 'Serial number is required'),
    installedByDealer: z.boolean(),
})

export const gvwRevisionSchema = z.object({
    newGVW: z.coerce.number().min(1000, 'GVW must be at least 1,000 kg'),
    gvwCertificateNo: z
        .string()
        .trim()
        .min(3, 'Certificate number is required'),
})

// ─── Inferred types ───────────────────────────────────────────────────────────

export type AddressChangeFormData = z.infer<typeof addressChangeSchema>
export type NameChangeFormData = z.infer<typeof nameChangeSchema>
export type NomineeChangeFormData = z.infer<typeof nomineeChangeSchema>
export type IDVRevisionFormData = z.infer<typeof idvRevisionSchema>
export type NCBCorrectionFormData = z.infer<typeof ncbCorrectionSchema>
export type AddOnChangeFormData = z.infer<typeof addOnChangeSchema>
export type CoverTypeChangeFormData = z.infer<typeof coverTypeChangeSchema>
export type HypothecationAddFormData = z.infer<typeof hypothecationAddSchema>
export type HypothecationChangeFormData = z.infer<
    typeof hypothecationChangeSchema
>
export type HypothecationRemoveFormData = z.infer<
    typeof hypothecationRemoveSchema
>
export type VehicleDetailsFormData = z.infer<typeof vehicleDetailsSchema>
export type CNGKitFormData = z.infer<typeof cngKitSchema>
export type GVWRevisionFormData = z.infer<typeof gvwRevisionSchema>

// ─── Schema + defaults registry ──────────────────────────────────────────────

export function getSchemaForType(type: MotorEndorsementType): z.ZodTypeAny {
    switch (type) {
        case 'ADDRESS_CHANGE':
            return addressChangeSchema
        case 'NAME_CHANGE':
            return nameChangeSchema
        case 'NOMINEE_CHANGE':
            return nomineeChangeSchema
        case 'IDV_REVISION':
            return idvRevisionSchema
        case 'NCB_CORRECTION':
            return ncbCorrectionSchema
        case 'ADD_ON_CHANGE':
            return addOnChangeSchema
        case 'COVER_TYPE_CHANGE':
            return coverTypeChangeSchema
        case 'HYPOTHECATION_ADD':
            return hypothecationAddSchema
        case 'HYPOTHECATION_CHANGE':
            return hypothecationChangeSchema
        case 'HYPOTHECATION_REMOVE':
            return hypothecationRemoveSchema
        case 'VEHICLE_DETAILS':
            return vehicleDetailsSchema
        case 'CNG_KIT_ADDITION':
            return cngKitSchema
        case 'GVW_REVISION':
            return gvwRevisionSchema
    }
}

export function getDefaultsForType(
    type: MotorEndorsementType
): Record<string, unknown> {
    switch (type) {
        case 'ADDRESS_CHANGE':
            return { newAddress: '', newCity: '', newState: '', newPincode: '' }
        case 'NAME_CHANGE':
            return { correctedName: '', reason: '' }
        case 'NOMINEE_CHANGE':
            return {
                nomineeName: '',
                relationship: '',
                nomineeDOB: '',
                sharePercentage: 100,
            }
        case 'IDV_REVISION':
            return { newIDV: '', reason: '' }
        case 'NCB_CORRECTION':
            return { correctedNCB: '' }
        case 'ADD_ON_CHANGE':
            return { activeAddOns: ['ZERO_DEP', 'ENGINE_PROT', 'RSA'] }
        case 'COVER_TYPE_CHANGE':
            return { newCoverType: '' }
        case 'HYPOTHECATION_ADD':
        case 'HYPOTHECATION_CHANGE':
            return {
                bankName: '',
                branchName: '',
                loanAccountNo: '',
                agreementDate: '',
                financeCity: '',
            }
        case 'HYPOTHECATION_REMOVE':
            return { removalReason: '', nocAcknowledged: false }
        case 'VEHICLE_DETAILS':
            return { newEngineNo: '', newChassisNo: '', changeReason: '' }
        case 'CNG_KIT_ADDITION':
            return {
                kitMake: '',
                kitCapacity: '',
                kitSerialNo: '',
                installedByDealer: false,
            }
        case 'GVW_REVISION':
            return {
                newGVW: '',
                gvwCertificateNo: '',
            }
    }
}
