import { z } from 'zod'

export const ratingCodeSchema = z.object({
    ratingCode: z.string().trim().min(1, 'Rating code is required'),
    ratingDescription: z
        .string()
        .trim()
        .min(1, 'Rating description is required'),
    ratingRank: z.coerce
        .number()
        .int('Rank must be a whole number')
        .min(1, 'Rank must be at least 1'),
    ratingCategory: z.string(),
    isCbrEligible: z.boolean(),
})

export type RatingCodeFormData = z.infer<typeof ratingCodeSchema>
