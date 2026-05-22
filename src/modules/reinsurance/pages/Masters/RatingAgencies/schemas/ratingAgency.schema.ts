import { z } from 'zod'

export const ratingAgencySchema = z.object({
    authorityCode: z.string().trim().min(1, 'Authority code is required'),
    authorityName: z.string().trim().min(1, 'Authority name is required'),
    countryCode: z.string(),
    website: z.string().url('Invalid URL format').or(z.literal('')),
    isIrdaiRecognized: z.boolean(),
    isActive: z.boolean(),
})

export type RatingAgencyFormData = z.infer<typeof ratingAgencySchema>
