import { z } from 'zod'

export const suggestedQuestionSchema = z.object({
    question: z.string().trim().min(1, 'Question text is required'),
    categorycode: z.string(),
    sortorder: z.coerce.number().int().min(0),
    isactive: z.boolean(),
})

export type SuggestedQuestionFormData = z.infer<typeof suggestedQuestionSchema>
