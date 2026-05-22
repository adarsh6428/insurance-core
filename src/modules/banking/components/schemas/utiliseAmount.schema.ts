import { z } from 'zod'

const referenceItemSchema = z.object({
    key: z.string(),
    value: z.string(),
})

export const utiliseAmountSchema = z
    .object({
        referenceItems: z.array(referenceItemSchema).min(1),
        amount: z
            .string()
            .min(1, 'Amount is required')
            .refine(
                (v) => parseFloat(v || '0') > 0,
                'Amount must be greater than 0'
            ),
    })
    .refine(
        (d) =>
            d.referenceItems.some(
                (r) => r.key.trim() !== '' && r.value.trim() !== ''
            ),
        {
            message: 'At least one reference key-value is required',
            path: ['referenceItems'],
        }
    )

export type UtiliseAmountFormData = z.infer<typeof utiliseAmountSchema>
