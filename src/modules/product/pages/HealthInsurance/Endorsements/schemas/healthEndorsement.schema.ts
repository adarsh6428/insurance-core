/**
 * healthEndorsement.schema.ts
 * Zod validation schemas for each health endorsement type.
 */
import { z } from 'zod'

import type { HealthEndorsementType } from '../../types/health.types'

// ─── Individual Schemas ──────────────────────────────────────────────────────

export const memberAdditionSchema = z.object({
    memberName: z.string().trim().min(1, 'Name is required').max(100),
    memberDob: z.string().min(1, 'Date of birth is required'),
    memberGender: z.string().min(1, 'Gender is required'),
    memberRelationship: z.string().min(1, 'Relationship is required'),
})
export type MemberAdditionFormData = z.infer<typeof memberAdditionSchema>

export const memberDeletionSchema = z.object({
    memberToDelete: z.string().min(1, 'Please select a member'),
    deletionReason: z.string().trim().min(1, 'Reason is required').max(200),
})
export type MemberDeletionFormData = z.infer<typeof memberDeletionSchema>

export const sumInsuredEnhancementSchema = z.object({
    newSumInsured: z.coerce
        .number()
        .min(100000, 'Minimum ₹1 Lakh')
        .max(50000000, 'Maximum ₹5 Crore'),
    reason: z.string().trim().min(1, 'Reason is required').max(200),
})
export type SumInsuredEnhancementFormData = z.infer<
    typeof sumInsuredEnhancementSchema
>

export const sumInsuredReductionSchema = z.object({
    newSumInsured: z.coerce
        .number()
        .min(100000, 'Minimum ₹1 Lakh')
        .max(50000000, 'Maximum ₹5 Crore'),
    reason: z.string().trim().min(1, 'Reason is required').max(200),
})
export type SumInsuredReductionFormData = z.infer<
    typeof sumInsuredReductionSchema
>

export const planUpgradeSchema = z.object({
    newPlanTier: z.string().min(1, 'Select new plan tier'),
})
export type PlanUpgradeFormData = z.infer<typeof planUpgradeSchema>

export const planDowngradeSchema = z.object({
    newPlanTier: z.string().min(1, 'Select new plan tier'),
})
export type PlanDowngradeFormData = z.infer<typeof planDowngradeSchema>

export const roomCategoryChangeSchema = z.object({
    newRoomCategory: z.string().min(1, 'Select new room category'),
})
export type RoomCategoryChangeFormData = z.infer<
    typeof roomCategoryChangeSchema
>

export const zoneChangeSchema = z.object({
    newZone: z.string().min(1, 'Select new zone'),
    newCity: z.string().trim().min(1, 'City is required').max(50),
})
export type ZoneChangeFormData = z.infer<typeof zoneChangeSchema>

export const addressChangeSchema = z.object({
    newAddress: z.string().trim().min(1, 'Address is required').max(200),
    newCity: z.string().trim().min(1, 'City is required').max(50),
    newState: z.string().trim().min(1, 'State is required').max(50),
    newPincode: z
        .string()
        .trim()
        .regex(/^\d{6}$/, 'Must be 6 digits'),
})
export type AddressChangeFormData = z.infer<typeof addressChangeSchema>

export const nameCorrectionSchema = z.object({
    correctedName: z
        .string()
        .trim()
        .min(1, 'Corrected name is required')
        .max(100),
    reason: z.string().trim().min(1, 'Reason is required').max(200),
})
export type NameCorrectionFormData = z.infer<typeof nameCorrectionSchema>

export const nomineeChangeSchema = z.object({
    nomineeName: z.string().trim().min(1, 'Nominee name is required').max(100),
    nomineeRelationship: z.string().min(1, 'Relationship is required'),
    nomineeDob: z.string().min(1, 'Date of birth is required'),
    sharePercentage: z.coerce.number().min(1).max(100),
    isMinor: z.boolean(),
    appointeeName: z.string(),
})
export type NomineeChangeFormData = z.infer<typeof nomineeChangeSchema>

export const contactUpdateSchema = z.object({
    newMobile: z
        .string()
        .trim()
        .regex(/^[6-9]\d{9}$/, 'Valid 10-digit mobile number'),
    newEmail: z.string().trim().email('Valid email required'),
})
export type ContactUpdateFormData = z.infer<typeof contactUpdateSchema>

// ─── Schema + Defaults Registry ──────────────────────────────────────────────

const SCHEMA_MAP: Record<HealthEndorsementType, z.ZodTypeAny> = {
    MEMBER_ADDITION: memberAdditionSchema,
    MEMBER_DELETION: memberDeletionSchema,
    SUM_INSURED_ENHANCEMENT: sumInsuredEnhancementSchema,
    SUM_INSURED_REDUCTION: sumInsuredReductionSchema,
    PLAN_UPGRADE: planUpgradeSchema,
    PLAN_DOWNGRADE: planDowngradeSchema,
    ROOM_CATEGORY_CHANGE: roomCategoryChangeSchema,
    ZONE_CHANGE: zoneChangeSchema,
    ADDRESS_CHANGE: addressChangeSchema,
    NAME_CORRECTION: nameCorrectionSchema,
    NOMINEE_CHANGE: nomineeChangeSchema,
    CONTACT_UPDATE: contactUpdateSchema,
}

const DEFAULTS_MAP: Record<HealthEndorsementType, Record<string, unknown>> = {
    MEMBER_ADDITION: {
        memberName: 'Priya Mehta',
        memberDob: '2001-06-15',
        memberGender: 'FEMALE',
        memberRelationship: 'DAUGHTER',
    },
    MEMBER_DELETION: {
        memberToDelete: 'Rahul Mehta',
        deletionReason: 'SEPARATE_POLICY',
    },
    SUM_INSURED_ENHANCEMENT: {
        newSumInsured: 1500000,
        reason: 'Need higher coverage due to rising medical costs',
    },
    SUM_INSURED_REDUCTION: {
        newSumInsured: 500000,
        reason: 'Budget constraints, reducing coverage temporarily',
    },
    PLAN_UPGRADE: { newPlanTier: 'PLATINUM' },
    PLAN_DOWNGRADE: { newPlanTier: 'SILVER' },
    ROOM_CATEGORY_CHANGE: { newRoomCategory: 'SINGLE_AC' },
    ZONE_CHANGE: { newZone: 'ZONE_A', newCity: 'Mumbai' },
    ADDRESS_CHANGE: {
        newAddress: '402, Sai Heritage, Sector 21, Kharghar',
        newCity: 'Navi Mumbai',
        newState: 'Maharashtra',
        newPincode: '410210',
    },
    NAME_CORRECTION: {
        correctedName: 'Arjun Kumar Mehta',
        reason: 'TYPO',
    },
    NOMINEE_CHANGE: {
        nomineeName: 'Sunita Mehta',
        nomineeRelationship: 'MOTHER',
        nomineeDob: '1965-03-22',
        sharePercentage: 100,
        isMinor: false,
        appointeeName: '',
    },
    CONTACT_UPDATE: {
        newMobile: '9876543210',
        newEmail: 'arjun.mehta@gmail.com',
    },
}

export function getSchemaForType(type: HealthEndorsementType): z.ZodTypeAny {
    return SCHEMA_MAP[type]
}

export function getDefaultsForType(
    type: HealthEndorsementType
): Record<string, unknown> {
    return { ...DEFAULTS_MAP[type] }
}
