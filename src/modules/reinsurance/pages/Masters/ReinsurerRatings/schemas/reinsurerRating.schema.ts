import { z } from 'zod'

export const reinsurerRatingSchema = z.object({
    reinsurerCode: z.string().min(1, 'Reinsurer is required'),
    agencyCode: z.string().min(1, 'Rating agency is required'),
    ratingCode: z.string().min(1, 'Rating code is required'),
    effectiveFrom: z.string().min(1, 'Effective from date is required'),
    effectiveTo: z.string(),
    remarks: z.string(),
})

export type ReinsurerRatingFormData = z.infer<typeof reinsurerRatingSchema>
