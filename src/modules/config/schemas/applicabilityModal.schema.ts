import { z } from 'zod'

export const applicabilityModalSchema = z
    .object({
        fromEffectiveDate: z
            .string()
            .min(1, 'Applicable from date is required'),
        toEffectiveDate: z.string(),
        fromVersionId: z.string(),
        toVersionId: z.string(),
    })
    .refine(
        (data) => {
            if (data.toEffectiveDate && data.fromEffectiveDate) {
                return data.toEffectiveDate >= data.fromEffectiveDate
            }
            return true
        },
        {
            message: 'Must be after applicable from date',
            path: ['toEffectiveDate'],
        }
    )

export type ApplicabilityModalFormData = z.infer<
    typeof applicabilityModalSchema
>
