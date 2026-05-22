import { z } from 'zod'

export const suggestionMethodSchema = z.object({
    lob: z.string().min(1, 'LOB is required'),
    sublob: z.string(),
    suggestionmethod: z.string().trim().min(1, 'Suggestion method is required'),
    displaytext: z.string().trim().min(1, 'Display text is required'),
    dependency: z.boolean(),
    filtercondition: z.string(),
    metadataJson: z.string(), // validated on submit: must be valid JSON or empty
    status: z.enum(['ACTV', 'INACTV']),
})

export type SuggestionMethodFormData = z.infer<typeof suggestionMethodSchema>
