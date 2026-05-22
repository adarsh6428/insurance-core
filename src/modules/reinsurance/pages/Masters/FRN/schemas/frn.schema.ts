import { z } from 'zod'

export const frnSchema = z
    .object({
        frnnumber: z.string().trim().min(1, 'FRN Number is required'),
        validfrom: z.string().min(1, 'Valid From date is required'),
        validto: z.string(),
        metadata: z.string(),
    })
    .refine((d) => !d.validfrom || !d.validto || d.validto > d.validfrom, {
        path: ['validto'],
        message: 'Valid To date must be after Valid From date',
    })

export type FRNFormData = z.infer<typeof frnSchema>
