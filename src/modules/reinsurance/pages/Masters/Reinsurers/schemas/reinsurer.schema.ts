/**
 * Reinsurer main form schema
 */
import { z } from 'zod'
import { panSchema, gstSchema, tanSchema } from '../../../../schemas/common'

export const reinsurerSchema = z.object({
    // Basic Info
    reinsurerCode: z
        .string()
        .trim()
        .min(1, 'Reinsurer code is required')
        .max(20, 'Max 20 characters')
        .regex(/^[A-Z0-9]+$/, 'Only uppercase letters and numbers'),
    reinsurerName: z
        .string()
        .trim()
        .min(3, 'Name must be at least 3 characters'),
    reinsurerType: z.string().min(1, 'Reinsurer type is required'),
    reinsurerSubType: z.string(),
    isActive: z.boolean(),

    // Partner Info
    partnerId: z.string().nullable(),
    partnerSubType: z.string(),
    countryCode: z.string().min(1, 'Country for taxation is required'),
    currencyCode: z.string().min(1, 'Currency is required'),
    website: z
        .string()
        .regex(/^https?:\/\/.+\..+/, 'Must be a valid URL')
        .or(z.literal('')),

    // Tax & ID
    panNo: panSchema,
    gstNo: gstSchema,
    tanNo: tanSchema,

    // Registered Address
    addressType: z.string(),
    addressLine1: z.string().trim().min(1, 'Address line 1 is required'),
    addressLine2: z.string(),
    cityName: z.string().trim().min(1, 'City is required'),
    stateName: z.string().trim().min(1, 'State is required'),
    pinCode: z.string().min(1, 'PIN code is required'),
    countryName: z.string(),
    addressCountryCode: z.string(),

    // Regulatory
    irdaiRegistrationNo: z
        .string()
        .trim()
        .min(1, 'IRDAI Registration No is required'),
    registrationDate: z.string().min(1, 'Registration date is required'),

    // Capacity
    maxCapacity: z.coerce.number().min(0, 'Must be 0 or greater'),
    retentionCapacity: z.coerce.number().min(0, 'Must be 0 or greater'),

    // Internal tracking
    reinsurerId: z.number().nullable(),
    reinsurercredithistoryid: z.string().nullable(),
})

export type ReinsurerFormData = z.infer<typeof reinsurerSchema>
