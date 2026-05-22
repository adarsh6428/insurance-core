/**
 * Broker main form schema
 */
import { z } from 'zod'
import { panSchema, gstSchema, tanSchema } from '../../../../schemas/common'

export const brokerSchema = z
    .object({
        // Basic Info
        brokerCode: z
            .string()
            .trim()
            .min(1, 'Broker code is required')
            .max(10, 'Max 10 characters'),
        brokerName: z
            .string()
            .trim()
            .min(1, 'Broker name is required')
            .max(100, 'Max 100 characters'),
        brokerType: z.string().min(1, 'Broker type is required'),
        licenseNumber: z.string(),
        licenseValidFrom: z.string(),
        licenseValidTo: z.string(),
        remarks: z.string(),
        isActive: z.boolean(),

        // Tax & ID
        gstNo: gstSchema,
        panNo: panSchema,
        tanNo: tanSchema,
        taxCountryCode: z.string().min(1, 'Tax country is required'),
        currency: z.string().min(1, 'Currency is required'),

        // Address
        addressLine1: z.string().trim().min(1, 'Address line 1 is required'),
        addressLine2: z.string(),
        cityName: z.string().trim().min(1, 'City is required'),
        stateName: z.string().trim().min(1, 'State is required'),
        pinCode: z
            .string()
            .min(1, 'PIN code is required')
            .regex(/^\d{6}$/, 'PIN must be exactly 6 digits'),
        countryCode: z.string().min(1, 'Country is required'),
        countryName: z.string(),
    })
    .refine(
        (data) => {
            if (data.licenseValidFrom && data.licenseValidTo) {
                return data.licenseValidTo >= data.licenseValidFrom
            }
            return true
        },
        {
            message: 'Valid To must be on or after Valid From',
            path: ['licenseValidTo'],
        }
    )

export type BrokerFormData = z.infer<typeof brokerSchema>
