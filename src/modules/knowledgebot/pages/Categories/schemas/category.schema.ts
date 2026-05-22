import { z } from 'zod'

export const categorySchema = z.object({
    id: z.number().optional(),
    code: z.string().min(1, 'Code is required'),
    name: z.string().min(1, 'Name is required'),
    displayname: z.string().min(1, 'Display name is required'),
    parentid: z.string(),
    description: z.string(),
    domaincontext: z.string(),
    extractionrules: z.array(z.string()),
    highimpactpatterns: z.array(z.string()),
})

export type CategoryFormData = z.infer<typeof categorySchema>
