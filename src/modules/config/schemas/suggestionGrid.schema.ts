import { z } from 'zod'

export const suggestionGridSchema = z.object({
    prodsuggestmethodid: z.string().min(1, 'Method is required'),
    setcode: z.string().trim().min(1, 'Setcode is required'),
    status: z.enum(['ACTV', 'INACTV']),
    metadataJson: z.string(), // validated on submit: must be valid JSON array or empty
})

export type SuggestionGridFormData = z.infer<typeof suggestionGridSchema>
