import { z } from 'zod'

export const stampDutySchema = z
    .object({
        stampid: z.string().trim().min(1, 'Stamp ID is required'),
        stampamount: z
            .string()
            .min(1, 'Stamp duty amount is required')
            .refine((v) => parseFloat(v) > 0, 'Amount must be greater than 0'),
        stampdutydate: z.string().min(1, 'Stamp duty date is required'),
        validfrom: z.string().min(1, 'Valid from date is required'),
        validtill: z.string().min(1, 'Valid till date is required'),
        currencycode: z.string(),
        thresholdamount: z.string(),
        certificatenumber: z
            .string()
            .trim()
            .min(1, 'Certificate number is required'),
        defacenumber: z.string().trim().min(1, 'Deface number is required'),
        lob: z.string(),
        sublob: z.string(),
        productid: z.string(),
        policyid: z.string(),
        endorsementid: z.string(),
        transactiontypecode: z.string().min(1, 'Transaction type is required'),
    })
    .refine(
        (d) =>
            !(d.validfrom && d.validtill) ||
            new Date(d.validtill) >= new Date(d.validfrom),
        { message: 'End date must be after start date', path: ['validtill'] }
    )

export type StampDutyFormData = z.infer<typeof stampDutySchema>
