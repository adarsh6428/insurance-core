import { z } from 'zod'

export const payoutActionSchema = z.object({
    remarks: z.string(),
})

export type PayoutActionFormData = z.infer<typeof payoutActionSchema>
