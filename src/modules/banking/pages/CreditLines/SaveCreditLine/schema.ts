/**
 * CreditLine Zod Schema
 * Replaces manual validation in useSaveCreditLineForm
 */
import { z } from 'zod'

const rmDetailSchema = z.object({
    rmid: z.string(),
    rmname: z.string(),
})

export const creditLineSchema = z
    .object({
        // Party details
        partyid: z.string().trim().min(1, 'This field is required'),
        partyname: z.string().trim().min(1, 'This field is required'),
        partytype: z.string(),
        contactnumber: z.string(),
        email: z.string().email('Please enter a valid email').or(z.literal('')),

        // Credit line details
        sanctionedlimit: z
            .string()
            .min(1, 'This field is required')
            .refine(
                (v) => parseFloat(v || '0') > 0,
                'Please enter a valid amount'
            ),
        effectivedate: z.string().min(1, 'This field is required'),
        expirydate: z.string().min(1, 'This field is required'),
        currencycode: z.string(),
        interestrate: z.string().refine((v) => {
            if (!v) return true
            const n = parseFloat(v)
            return n >= 0 && n <= 100
        }, 'Rate must be between 0 and 100'),
        paymentterms: z.string(),

        // Additional details
        collateraldetails: z.string(),
        remarks: z.string(),

        // RM details (repeater)
        rmdetails: z.array(rmDetailSchema),
    })
    .refine(
        (data) => {
            if (!data.effectivedate || !data.expirydate) return true
            return data.expirydate >= data.effectivedate
        },
        {
            message: 'Expiry date must be after effective date',
            path: ['expirydate'],
        }
    )

export type CreditLineFormData = z.infer<typeof creditLineSchema>
