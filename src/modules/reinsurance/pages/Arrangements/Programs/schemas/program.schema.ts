/**
 * Program Zod schema — Phase 4B migration
 * Validates the program wizard form (ProgramFormData)
 */
import { z } from 'zod'

// ── Commission sub-schemas ────────────────────────────────────────────

const commissionSetupSchema = z.object({
    id: z.string(),
    setupType: z.enum(['slidingscale', 'profitcommission']),
    commissionRate: z.number(),
    minPercentage: z.number(),
    maxPercentage: z.number(),
    slidingScaleBasis: z.string(),
    isActive: z.boolean(),
})

const treatyCommissionOverrideSchema = z.object({
    id: z.string(),
    reinsurerCode: z.string(),
    reinsurerName: z.string().optional(),
    commissionType: z.enum(['FIXED', 'SLIDINGSCALE']),
    fixedCommissionRate: z.number().nullable(),
    isProfitCommission: z.boolean(),
    commissionSetups: z.array(commissionSetupSchema),
})

// ── Cession config sub-schemas ────────────────────────────────────────

const cessionConfigTreatySchema = z.object({
    id: z.string(),
    treatyMapId: z.string().optional(),
    treatyId: z.string(),
    treatyCode: z.string(),
    treatyName: z.string(),
    treatyTypeCode: z.string(),
    treatyTypeName: z.string(),
    sequence: z.number(),
    cessionpercentage: z.number().nullable(),
    maxcessionlimit: z.number().nullable(),
    retentionamount: z.number().nullable(),
    surpluslinesize: z.number().nullable(),
    nooflines: z.number().nullable(),
    surplustotalcapacity: z.number().nullable(),
    businesstype: z.string(),
    treatytypecode: z.string(),
    commissionOverrides: z.array(treatyCommissionOverrideSchema).optional(),
})

const cessionConfigTreatyTypeSchema = z.object({
    treatytypeid: z.string(),
    treatytypecode: z.string(),
    treatytypename: z.string(),
    treatycategory: z.string(),
    businesstype: z.string(),
    selectedTreaties: z.array(cessionConfigTreatySchema),
    isExpanded: z.boolean(),
})

// ── Basic info schema ─────────────────────────────────────────────────

const basicInfoSchema = z.object({
    programCode: z.string(),
    programName: z.string().trim().min(1, 'Program name is required'),
    programType: z.string(),
    lob: z.string().min(1, 'At least one Line of Business is required'),
    lobName: z.string().optional(),
    riGroupCode: z.string().min(1, 'Program Group is required'),
    fromEffectiveDate: z.string().min(1, 'From effective date is required'),
    toEffectiveDate: z.string(),
    fromUwDate: z.string(),
    toUwDate: z.string(),
    remarks: z.string(),
    isActive: z.boolean(),
})

// ── Legacy sub-schemas (included for type compatibility) ──────────────

const treatyMappingItemSchema = z.object({
    id: z.string(),
    treatyId: z.string(),
    treatyCode: z.string(),
    treatyName: z.string(),
    treatyType: z.string(),
    treatyTypeCode: z.string(),
    treatyTypeName: z.string().optional(),
    sequence: z.number(),
    cessionpercentage: z.number().nullable(),
    mincessionlimit: z.number().nullable(),
    maxcessionlimit: z.number().nullable(),
    retentionamount: z.number().nullable(),
    surpluslinesize: z.number().nullable(),
    nooflines: z.number().nullable(),
    retentiontype: z.string().nullable(),
    surplustotalcapacity: z.number().nullable(),
})

const treatyMappingSchema = z.object({
    selectedTreatyIds: z.array(z.string()),
    treaties: z.array(treatyMappingItemSchema),
})

const commissionOverrideSchema = z.object({
    id: z.string(),
    treatyCode: z.string(),
    reinsurerCode: z.string(),
    commissionType: z.enum(['FIXED', 'SLIDINGSCALE']),
    fixedCommissionRate: z.number().nullable(),
    isProfitCommission: z.boolean(),
    isActive: z.boolean(),
    commissionSetups: z.array(commissionSetupSchema),
})

const nonProportionalTreatySchema = z.object({
    id: z.string(),
    treatyCode: z.string(),
    layerNumber: z.number().nullable(),
    aggregateDeductible: z.number().nullable(),
    aggregateLimit: z.number().nullable(),
    premiumType: z.string(),
    annualPremium: z.number().nullable(),
    minimumDepositPremium: z.number().nullable(),
    layerPremium: z.number().nullable(),
    rateOnLine: z.number().nullable(),
    noOfReinstatement: z.number().nullable(),
    freeReinstatement: z.number().nullable(),
    reinstatementPremiumPercent: z.number().nullable(),
})

// ── Main program form schema ──────────────────────────────────────────

export const programFormSchema = z.object({
    basicInfo: basicInfoSchema,
    treatyMapping: treatyMappingSchema,
    cessionConfig: z.object({
        selectedTreatyTypes: z.array(cessionConfigTreatyTypeSchema),
    }),
    commissionOverrides: z.array(commissionOverrideSchema),
    nonProportionalTreaties: z.array(nonProportionalTreatySchema),
})

export type ProgramFormSchema = z.infer<typeof programFormSchema>

// ── Step-level field groups for partial validation via trigger() ───────

export const BASIC_INFO_FIELDS = [
    'basicInfo.programName',
    'basicInfo.lob',
    'basicInfo.riGroupCode',
    'basicInfo.fromEffectiveDate',
] as const
