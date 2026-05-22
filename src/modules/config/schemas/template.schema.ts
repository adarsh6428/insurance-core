import { z } from 'zod'

export const addTemplateSchema = z.object({
    templateName: z
        .string()
        .trim()
        .min(1, 'Template name is required')
        .max(100, 'Max 100 characters'),
    copyFrom: z.string().optional(),
})

export type AddTemplateFormData = z.infer<typeof addTemplateSchema>
