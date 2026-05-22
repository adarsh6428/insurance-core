import { z } from 'zod'

export const proposalGroupSchema = z.object({
    keywordgroupname: z
        .string()
        .trim()
        .min(1, 'Template name is required')
        .max(100, 'Max 100 characters'),
    isdefault: z.boolean(),
})

export type ProposalGroupFormData = z.infer<typeof proposalGroupSchema>
