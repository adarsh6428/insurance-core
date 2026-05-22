/**
 * Treaty Zod schema — Phase 4A migration
 * Validates the treaty wizard form (TreatyTypeFormData)
 */
import { z } from 'zod'

// Helper for optional numeric fields that can be number or empty string
const optionalNumber = z.union([z.number(), z.literal('')])

// ── Reinsurer sub-schemas ──────────────────────────────────────────────

const slidingScaleCommissionSchema = z.object({
    rireinsurercommissionsetupid: z.string().optional(),
    commissionrate: z.number(),
    setuptype: z.string(),
    minpercentage: z.number(),
    maxpercentage: z.number(),
    slidingscalebasis: z.string(),
    fromeffectivedate: z.string(),
    toeffectivedate: z.string(),
    isactive: z.boolean(),
})

const profitSharingBandSchema = z.object({
    id: z.string().optional(),
    fromlossratio: z.number(),
    tolossratio: z.number(),
    profitsharingpercentage: z.number(),
    isactive: z.boolean(),
})

const reinsurerParticipationSchema = z.object({
    participationid: z.string().optional(),
    reinsurercode: z.string(),
    reinsurername: z.string(),
    reinsurerrole: z.enum(['LEAD', 'FOLLOW']),
    participationpercent: z.number(),
    commissiontype: z.enum(['FIXED', 'SLIDINGSCALE']),
    fixedcommissionrate: z.number(),
    isprofitcommission: z.boolean(),
    slidingscalebasis: z.union([
        z.enum(['LOSS', 'PREMIUM', 'lossratio', 'profit']),
        z.literal(''),
    ]),
    minpercentage: z.number(),
    maxpercentage: z.number(),
    brokeragepaidby: z.string(),
    brokercode: z.string(),
    brokername: z.string(),
    brokerpercentage: z.number(),
    settlementwith: z.enum(['REINSURER', 'BROKER']),
    collateralflag: z.boolean(),
    collateraltype: z.union([
        z.enum(['letterofcredit', 'withheld']),
        z.literal(''),
    ]),
    withheldpercentage: z.union([z.number(), z.literal('')]),
    commissions: z.array(slidingScaleCommissionSchema),
    profitSharingBands: z.array(profitSharingBandSchema),
})

const commissionOverrideSchema = z.object({
    commissionid: z.string().optional(),
    reinsurercode: z.string(),
    reinsurername: z.string(),
    coveragegroupcode: z.string(),
    coveragegroupname: z.string(),
    commissiontype: z.enum(['FIXED', 'SLIDINGSCALE']),
    commissionrate: z.number(),
    isprofitcommission: z.boolean(),
    slidingscalebasis: z.union([
        z.enum(['LOSS', 'PREMIUM', 'lossratio', 'profit']),
        z.literal(''),
    ]),
    minpercentage: z.number().nullable(),
    maxpercentage: z.number().nullable(),
    fromeffectivedate: z.string(),
    toeffectivedate: z.string(),
    isactive: z.boolean(),
})

// ── Main treaty form schema ────────────────────────────────────────────

export const treatyFormSchema = z
    .object({
        // IDs (optional — absent on create)
        treatytypeid: z.number().optional(),
        treatyid: z.string().optional(),

        // Basic Information
        treatycode: z.string(),
        treatyuin: z.string(),
        treatyname: z.string().trim().min(1, 'Treaty name is required'),
        treatytypecode: z.string().min(1, 'Treaty type is required'),
        treatycategory: z.enum([
            'proportional',
            'nonproportional',
            'PROP',
            'NONPROP',
        ]),

        // Flags
        isreciprocal: z.boolean(),
        isretrocession: z.boolean(),

        // Period Dates
        fromeffectivedate: z.string().min(1, 'From effective date is required'),
        toeffectivedate: z.string(),
        fromunderwritingdate: z.string(),
        tounderwritingdate: z.string(),
        renewaldate: z.string(),

        // Classification
        businesstype: z
            .union([z.enum(['domestic', 'foreign']), z.literal('')])
            .refine((v) => v !== '', { message: 'Business type is required' }),
        reinsurancetype: z
            .union([z.enum(['inward', 'outward']), z.literal('')])
            .refine((v) => v !== '', {
                message: 'Reinsurance type is required',
            }),
        underwritingyear: z.string(),
        accountingperiod: z.string(),
        noticeperiodforcancellation: optionalNumber,

        // Settlement & Method
        settlementfrequency: z
            .string()
            .min(1, 'Settlement frequency is required'),
        accountingbasis: z
            .union([z.enum(['cleancut', 'runoff', 'cutoff']), z.literal('')])
            .refine((v) => v !== '', {
                message: 'Accounting basis is required',
            }),
        currencycode: z.string().min(1, 'Currency is required'),

        // Rate Configuration
        ratebasis: z.string().min(1, 'Rate basis is required'),
        rate: optionalNumber,
        basisforcalculation: z.string(),

        // Financial Limits
        aggregateannualtreatylimit: optionalNumber,
        cashcalllimit: optionalNumber,
        premiumreserve: optionalNumber,
        premiumreserveholdingperiod: optionalNumber,
        lossreserve: optionalNumber,
        lossreserveholdingperiod: optionalNumber,

        // Status & Other
        description: z.string(),
        remarks: z.string(),
        sortorder: z.number(),
        isactive: z.boolean(),
        approvalstatus: z.enum(['draft', 'pending', 'approved', 'rejected']),

        // Child entities
        reinsurers: z.array(reinsurerParticipationSchema),
        commissionOverrides: z.array(commissionOverrideSchema),

        // Tracking
        deletedReinsurerIds: z.array(z.string()),
        deletedCommissionIds: z.array(z.string()),
    })
    .refine(
        (data) => {
            // ONR-specific: rate is required
            if (data.ratebasis === 'ONR') {
                return data.rate !== '' && data.rate !== undefined
            }
            return true
        },
        {
            message: 'Rate is required when rate basis is ONR',
            path: ['rate'],
        }
    )
    .refine(
        (data) => {
            // ONR-specific: basis for calculation is required
            if (data.ratebasis === 'ONR') {
                return !!data.basisforcalculation
            }
            return true
        },
        {
            message: 'Basis for calculation is required when rate basis is ONR',
            path: ['basisforcalculation'],
        }
    )

export type TreatyFormSchema = z.infer<typeof treatyFormSchema>

// ── Step-level field groups for partial validation via trigger() ────────

export const TREATY_SETUP_FIELDS = [
    'treatyname',
    'treatytypecode',
    'treatycategory',
    'businesstype',
    'reinsurancetype',
    'fromeffectivedate',
    'currencycode',
    'settlementfrequency',
    'accountingbasis',
    'ratebasis',
    'rate',
    'basisforcalculation',
] as const
