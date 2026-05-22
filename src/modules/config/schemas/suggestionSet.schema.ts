import { z } from 'zod'

export const suggestionSetSchema = z.object({
    setcode: z.string().trim().min(1, 'Setcode is required'),
    productid: z.number().min(1, 'Product ID must be at least 1'),
    suggestcode: z.string().trim().min(1, 'Suggest code is required'),
    suggestname: z.string().trim().min(1, 'Suggest name is required'),
    sequenceno: z.number().min(1, 'Sequence must be at least 1'),
    addlcondition: z.string(),
    metadataJson: z.string(), // validated on submit: must be valid JSON object or empty
    status: z.enum(['ACTV', 'INACTV']),
    regcode: z.string().trim().min(1, 'Region code is required'),
})

export type SuggestionSetFormData = z.infer<typeof suggestionSetSchema>
