import { z } from 'zod'

export const knowledgeUnitSchema = z.object({
    title: z.string().min(1, 'Title is required'),
    summary: z.string(),
    content: z.string().min(1, 'Content is required'),
    categorycode: z.string(),
    tags: z.string(),
    questions: z.string(),
})

export type KnowledgeUnitFormData = z.infer<typeof knowledgeUnitSchema>
