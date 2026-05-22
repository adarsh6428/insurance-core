import { z } from 'zod'

export const housebankSchema = z
    .object({
        housebankcode: z
            .string()
            .trim()
            .min(1, 'Housebank code is required')
            .max(20),
        accountnumber: z.string().trim().min(1, 'Account number is required'),
        paymentmethod: z.string(),
        branchcode: z.string().max(20),
        module: z.string(),
        payoutsource: z.string(),
        fromeffectivedate: z.string().min(1, 'From date is required'),
        toeffectivedate: z.string(),
        status: z.enum(['ACTV', 'INAC']),
        bankdetails: z.string(),
        filterdataquery: z.string(),
        metadata: z.string(),
    })
    .refine(
        (data) => {
            if (data.module?.toUpperCase() === 'RECEIPT') {
                return data.paymentmethod.trim().length > 0
            }
            return true
        },
        {
            message: 'Payment method is required',
            path: ['paymentmethod'],
        }
    )

export type HousebankFormData = z.infer<typeof housebankSchema>
